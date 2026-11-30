#Requires -Version 7.4
<#
.SYNOPSIS
Deploys the Govern it demo: Contoso's AI governance hub on Azure AI Gateway, and a Contoso HR and a Contoso
Engineering project for each participant, all in one EU region.

.DESCRIPTION
Uses only the Azure CLI with your own sign-in, so it runs on macOS, Linux, Windows and in Azure Cloud Shell. It checks
the region first (Azure AI Gateway, DataZoneStandard models and quota) and stops with a clear message if the region
can't host the demo. Then it deploys the hub, the team spokes, the gateway telemetry and a Cost Management budget.
Rerun it to add participants or to restore the governance settings: it converges on what exists, and keeps every
participant in the same spoke account.

.EXAMPLE
./deploy.ps1

Deploys to the current az subscription in swedencentral, with you as the only participant.

.EXAMPLE
./deploy.ps1 -Participants alex@contoso.com,sam@contoso.com -AlertEmail platform@contoso.com

.EXAMPLE
./deploy.ps1 -Suffix rehearsal -Location francecentral
#>
[CmdletBinding()]
param(
    # Subscription to deploy to. Default: the current az account.
    [string]$SubscriptionId,

    # EU region where Azure AI Gateway runs. Every resource of the demo goes here.
    [ValidateSet('swedencentral', 'francecentral', 'northeurope', 'westeurope')]
    [string]$Location = 'swedencentral',

    # Participants as user principal names or object IDs of users in this tenant, or as upn=objectId pairs, which
    # need no directory lookup (for a pipeline identity that can't read users). Default: you.
    [string[]]$Participants = @(),

    # Short name for a separate demo environment in the same subscription, such as rehearsal.
    [ValidatePattern('^$|^[a-z0-9]{1,10}$')]
    [string]$Suffix = '',

    # Email address for the Cost Management budget alerts. Without one, the budgets have no alerts.
    [ValidatePattern('^$|^[^@\s]+@[^@\s]+\.[^@\s]+$')]
    [string]$AlertEmail = '',

    # Monthly budget for each demo resource group, in the billing currency of the subscription.
    [ValidateRange(1, 1000000)]
    [int]$MonthlyBudget = 50,

    # Leave out the public Microsoft Learn MCP server, so no tool call leaves the EU Data Zone.
    [switch]$NoLearnMcp,

    # Host of the Contoso GitLab instance, such as gitlab.com, to federate its MCP server with read-only tools. The
    # token comes from the GITLAB_MCP_TOKEN environment variable, or from a hidden prompt.
    [ValidatePattern('^$|^[A-Za-z0-9.-]+(:\d{1,5})?$')]
    [string]$GitLabHost = '',

    # Keep Foundry instant access, including the default Auto model, on in the hub and team accounts.
    [switch]$EnableInstantAccess
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
. (Join-Path $PSScriptRoot 'scripts/govern-common.ps1')

$infra = Join-Path $PSScriptRoot 'infra'
$catalog = Get-Content -LiteralPath (Join-Path $infra 'catalog.json') -Raw | ConvertFrom-Json -AsHashtable
$readerRoleId = 'acdd72a7-3385-48ef-bd42-f606fba81ae7'
$metricsPublisherRoleId = '3913510d-42f4-4e42-8a64-420c390055eb'
$containerAppsApi = '2025-01-01'
$stamp = [DateTime]::UtcNow.ToString('yyyyMMddHHmmss')

function Resolve-GovernParticipant([string]$Value) {
    $pair = ConvertFrom-GovernParticipantPair $Value
    if ($null -ne $pair) { return $pair }
    try {
        $user = Invoke-GovernAz -Arguments @('ad', 'user', 'show', '--id', $Value, '--output', 'json')
    } catch {
        throw "Participant '$Value' isn't a user in tenant $($account['tenantId']). Use a user principal name or object ID. $($_.Exception.Message)"
    }
    Get-GovernParticipant -ObjectId $user['id'] -UserName (Get-GovernUserName $user['userPrincipalName']) -UserPrincipalName $user['userPrincipalName']
}

function Get-GovernProviderState([string]$Namespace) {
    (Invoke-GovernAz -Arguments @('provider', 'show', '--namespace', $Namespace, '--subscription', $SubscriptionId, '--output', 'json'))['registrationState']
}

function Register-GovernResourceProvider {
    $pending = [Collections.Generic.List[string]]::new()
    foreach ($namespace in 'Microsoft.ApiManagement', 'Microsoft.CognitiveServices', 'Microsoft.App', 'Microsoft.OperationalInsights', 'Microsoft.Insights') {
        if ((Get-GovernProviderState $namespace) -ne 'Registered') {
            $null = Invoke-GovernAz -Arguments @('provider', 'register', '--namespace', $namespace, '--subscription', $SubscriptionId)
            $pending.Add($namespace)
        }
    }
    # Telemetry and budgets are optional, so their providers never block the deployment.
    foreach ($namespace in 'Microsoft.Monitor', 'Microsoft.Consumption') {
        try {
            if ((Get-GovernProviderState $namespace) -ne 'Registered') {
                $null = Invoke-GovernAz -Arguments @('provider', 'register', '--namespace', $namespace, '--subscription', $SubscriptionId)
            }
        } catch {
            Write-Warning "The $namespace resource provider couldn't be registered: $($_.Exception.Message)"
        }
    }
    $deadline = [DateTime]::UtcNow.AddMinutes(15)
    while ($pending.Count -gt 0) {
        if ([DateTime]::UtcNow -ge $deadline) { throw "Resource providers didn't finish registering within 15 minutes: $($pending -join ', ')." }
        Write-GovernInfo "Waiting for resource provider registration: $($pending -join ', ')..."
        Start-Sleep -Seconds 15
        $pending = [Collections.Generic.List[string]]@($pending | Where-Object { (Get-GovernProviderState $_) -ne 'Registered' })
    }
}

function Get-GovernGatewayRegion {
    try {
        $provider = Invoke-GovernAz -Arguments @('provider', 'show', '--namespace', 'Microsoft.ApiManagement', '--subscription', $SubscriptionId, '--output', 'json')
        $found = @($provider['resourceTypes'] | Where-Object { $_['resourceType'] -eq 'aigateways' } | ForEach-Object { $_['locations'] } |
            ForEach-Object { ("$_" -replace '\s', '').ToLowerInvariant() } | Where-Object { $_ } | Select-Object -Unique)
        if ($found.Count -gt 0) { return $found }
    } catch {
        Write-Warning "Azure AI Gateway regions couldn't be read from Microsoft.ApiManagement: $($_.Exception.Message)"
    }
    Write-Warning 'Assuming that Azure AI Gateway runs in the EU regions where it launched.'
    $GovernRegions
}

function Get-GovernDeploymentFailure([string]$ResourceGroupName, [string]$DeploymentName, [int]$Depth = 0) {
    try {
        $operations = @(Invoke-GovernAz -Arguments @('deployment', 'operation', 'group', 'list', '--resource-group', $ResourceGroupName,
            '--name', $DeploymentName, '--subscription', $SubscriptionId, '--output', 'json'))
    } catch {
        return "The operations of $DeploymentName couldn't be read: $($_.Exception.Message)"
    }
    foreach ($operation in $operations) {
        $properties = $operation['properties']
        if (-not $properties -or $properties['provisioningState'] -ne 'Failed') { continue }
        $target = if ($properties['targetResource']) { "$($properties['targetResource']['id'])" } else { '' }
        if ($Depth -lt 3 -and $target -match '/resourceGroups/([^/]+)/providers/Microsoft\.Resources/deployments/([^/]+)$') {
            Get-GovernDeploymentFailure -ResourceGroupName $Matches[1] -DeploymentName $Matches[2] -Depth ($Depth + 1)
        }
        $message = if ($properties['statusMessage']) { $properties['statusMessage'] | ConvertTo-Json -Depth 20 -Compress } else { '' }
        "$($target): $message"
    }
}

# Deploys a template with its parameters in a file only you can read, and returns the deployment outputs.
function Invoke-GovernDeployment([string]$ResourceGroupName, [string]$Name, [string]$TemplateFile, [hashtable]$Parameters) {
    $file = Write-GovernParameterFile -Parameters $Parameters
    try {
        $result = Invoke-GovernAzRaw -ShowWarnings -Arguments @('deployment', 'group', 'create', '--resource-group', $ResourceGroupName,
            '--name', $Name, '--template-file', $TemplateFile, '--parameters', "@$file", '--mode', 'Incremental',
            '--subscription', $SubscriptionId, '--query', 'properties.outputs', '--output', 'json')
    } finally {
        Remove-Item -LiteralPath $file -Force -ErrorAction SilentlyContinue
    }
    foreach ($line in @($result.Errors -split "`n")) {
        if ($line -match '^WARNING:\s*(.+)$') { Write-Warning $Matches[1] }
    }
    if ($result.ExitCode -ne 0) {
        $failures = @(Get-GovernDeploymentFailure -ResourceGroupName $ResourceGroupName -DeploymentName $Name | Where-Object { $_ })
        throw "Deployment $Name in $ResourceGroupName failed. $($result.Errors)$(if ($failures.Count -gt 0) { ' | ' + ($failures -join ' | ') })"
    }
    $outputs = @{}
    if (-not [string]::IsNullOrWhiteSpace($result.Output)) {
        $raw = $result.Output | ConvertFrom-Json -AsHashtable -Depth 100
        if ($raw -is [Collections.IDictionary]) {
            foreach ($key in @($raw.Keys)) { $outputs[$key] = $raw[$key]['value'] }
        }
    }
    $outputs
}

function Invoke-GovernHrToolsRestart {
    try {
        $app = Invoke-GovernAz -Arguments @('rest', '--method', 'get', '--url', "$($appPath)?api-version=$containerAppsApi", '--output', 'json')
        $revision = $app['properties']['latestRevisionName']
        $null = Invoke-GovernAz -Arguments @('rest', '--method', 'post', '--url', "$($appPath)/revisions/$($revision)/restart?api-version=$containerAppsApi")
        Write-GovernInfo "Restarted the HR tools revision $revision, so it uses the new key."
    } catch {
        Write-Warning "Restart the HR tools container app, so it uses its new key: $($_.Exception.Message)"
    }
}

# Optional: without it the demo still works, but the AI Gateway portal's Monitoring page stays empty.
function Connect-GovernTelemetry([hashtable]$HubOutputs) {
    try {
        $component = $null
        for ($attempt = 1; $attempt -le 40 -and -not $component; $attempt++) {
            $candidate = Invoke-GovernAz -Arguments @('rest', '--method', 'get', '--url', "$($HubOutputs.appInsightsId)?api-version=2020-02-02", '--output', 'json')
            $properties = $candidate['properties']
            if ($properties -and $properties['OTLPMetricsEndpoint'] -and $properties['OTLPLogsEndpoint'] -and
                $properties['OTLPTracesEndpoint'] -and $properties['DataCollectionRuleResourceId']) {
                $component = $properties
            } else {
                Start-Sleep -Seconds 15
            }
        }
        if (-not $component) { throw 'Application Insights reported no OTLP endpoints within 10 minutes.' }
        # The data collection rule is in a managed resource group whose deny assignment blocks template deployments.
        $rule = $component['DataCollectionRuleResourceId']
        $granted = @(Invoke-GovernAz -Arguments @('role', 'assignment', 'list', '--scope', $rule, '--subscription', $SubscriptionId, '--output', 'json') |
            Where-Object { "$($_['principalId'])" -ieq $HubOutputs.gatewayPrincipalId -and "$($_['roleDefinitionId'])" -like "*$metricsPublisherRoleId" })
        if ($granted.Count -eq 0) {
            $null = Invoke-GovernAz -Arguments @('role', 'assignment', 'create', '--assignee-object-id', $HubOutputs.gatewayPrincipalId,
                '--assignee-principal-type', 'ServicePrincipal', '--role', $metricsPublisherRoleId, '--scope', $rule,
                '--subscription', $SubscriptionId, '--output', 'none')
        }
        $parameters = @{
            gatewayName = $HubOutputs.gatewayName
            metricsEndpoint = $component['OTLPMetricsEndpoint']
            logsEndpoint = $component['OTLPLogsEndpoint']
            tracesEndpoint = $component['OTLPTracesEndpoint']
        }
        for ($attempt = 1; ; $attempt++) {
            try {
                $null = Invoke-GovernDeployment -ResourceGroupName $names.HubResourceGroupName -Name "govern-telemetry-$stamp-$attempt" `
                    -TemplateFile (Join-Path $infra 'telemetry.bicep') -Parameters $parameters
                return $true
            } catch {
                if ($attempt -ge 6) { throw }
                Write-Warning "Telemetry exporter attempt $attempt failed, typically while the role assignment propagates. Retrying in 30 seconds."
                Start-Sleep -Seconds 30
            }
        }
    } catch {
        Write-Warning "AI Gateway telemetry wasn't configured: $($_.Exception.Message) The demo still works; rerun deploy.ps1, or select Monitoring > Configure in the AI Gateway portal."
        return $false
    }
}

# Creates or updates the monthly Cost Management budget on one resource group. Optional: a failure only warns.
function Invoke-GovernBudget([string]$ResourceGroupName) {
    try {
        $path = "/subscriptions/$SubscriptionId/resourceGroups/$ResourceGroupName/providers/Microsoft.Consumption/budgets/$($names.BudgetName)"
        $existing = Invoke-GovernAz -Arguments @('rest', '--method', 'get', '--url', "$($path)?api-version=2024-08-01", '--output', 'json') -AllowNotFound
        $startDate = [DateTime]::UtcNow.ToString('yyyy-MM-01')
        if ($existing -is [Collections.IDictionary] -and $existing['properties'] -and $existing['properties']['timePeriod']) {
            $value = $existing['properties']['timePeriod']['startDate']
            $startDate = if ($value -is [datetime]) { $value.ToString('yyyy-MM-dd') } else { "$value".Substring(0, 10) }
        }
        $null = Invoke-GovernDeployment -ResourceGroupName $ResourceGroupName -Name "govern-budget-$stamp" `
            -TemplateFile (Join-Path $infra 'budget.bicep') -Parameters @{
                budgetName = $names.BudgetName
                amount = $MonthlyBudget
                startDate = $startDate
                alertEmails = [object[]]@($AlertEmail | Where-Object { $_ })
            }
        $true
    } catch {
        Write-Warning "The Cost Management budget on $ResourceGroupName wasn't set: $($_.Exception.Message) Budgets aren't available for every subscription type; the demo still works."
        $false
    }
}

# Application Insights creates a Failure Anomalies smart detection rule with each new component, and "Failure Anomalies
# is a global service, so rule location is created on the global location". The demo keeps every resource in its EU
# region and doesn't use the rule, so each run deletes it, with its default action group. Optional: a failure warns.
function Invoke-GovernSmartDetectionRemoval {
    try {
        $targets = @(Invoke-GovernAz -Arguments @('resource', 'list', '--resource-group', $names.HubResourceGroupName,
                '--subscription', $SubscriptionId, '--output', 'json') | Where-Object {
            $_ -and ("$($_['type'])" -ieq 'Microsoft.AlertsManagement/smartDetectorAlertRules' -or
                ("$($_['type'])" -ieq 'Microsoft.Insights/actionGroups' -and "$($_['name'])" -eq 'Application Insights Smart Detection'))
        })
        foreach ($resource in $targets) {
            $null = Invoke-GovernAz -Arguments @('resource', 'delete', '--ids', $resource['id'])
            Write-GovernInfo "Deleted '$($resource['name'])', which Application Insights creates in the global location."
        }
    } catch {
        Write-Warning "The global Failure Anomalies rule in $($names.HubResourceGroupName) wasn't deleted: $($_.Exception.Message) Delete it there, or rerun deploy.ps1."
    }
}

# Writes the chargeback query with every team project's managed identity, and returns its path.
function Write-GovernChargebackQuery([object[]]$Projects) {
    $teams = @{}
    foreach ($entry in $catalog.teams) { $teams[$entry.id] = $entry }
    $rows = @(foreach ($project in $Projects) {
        $team = $teams["$($project['team'])"]
        '    "{0}", "{1}", "{2}", "{3}"' -f $project['principalId'], $project['name'], $team.displayName, $team.costCenter
    })
    $body = $rows -join ",`n"
    $template = Get-Content -LiteralPath (Join-Path $infra 'chargeback.kql') -Raw
    $query = $template -replace '(?s)(datatable\([^)]*\)\s*\[).*?(\r?\n\];)', { $_.Groups[1].Value + "`n" + $body + $_.Groups[2].Value }
    $folder = Join-Path $PSScriptRoot 'out'
    $null = New-Item -ItemType Directory -Path $folder -Force
    $path = Join-Path $folder "chargeback-$($names.HubResourceGroupName).kql"
    Set-Content -LiteralPath $path -Value $query -Encoding utf8NoBOM -NoNewline
    $path
}

Write-GovernInfo 'Checking your Azure CLI sign-in...'
$account = Get-GovernAzAccount
if (-not $SubscriptionId) { $SubscriptionId = $account['id'] }
$subscription = Invoke-GovernAz -Arguments @('account', 'show', '--subscription', $SubscriptionId, '--output', 'json')
$SubscriptionId = $subscription['id']
if ($subscription['tenantId'] -ne $account['tenantId']) {
    throw "Subscription $SubscriptionId is in tenant $($subscription['tenantId']), but az looks up users in tenant $($account['tenantId']). Run 'az account set --subscription $SubscriptionId' first."
}

# Participants are resolved, and their project names checked, before anything changes in Azure.
$inputs = @($Participants | ForEach-Object { $_ -split '[,;\s]+' } | Where-Object { $_ })
if ($inputs.Count -eq 0) {
    if ($account['user']['type'] -ne 'user') {
        throw 'You are signed in as a service principal: pass -Participants with the user principal names or object IDs of the participants, or with upn=objectId pairs if it cannot read users.'
    }
    $inputs = @((Invoke-GovernAz -Arguments @('ad', 'signed-in-user', 'show', '--output', 'json'))['id'])
}
$resolved = [ordered]@{}
foreach ($value in $inputs) {
    $participant = Resolve-GovernParticipant -Value $value
    if (-not $resolved.Contains($participant.ObjectId)) { $resolved[$participant.ObjectId] = $participant }
}
$roster = @($resolved.Values)
$toolServers = @('hr-tools') + @(if (-not $NoLearnMcp) { 'learn' }) + @(if ($GitLabHost) { 'gitlab' })
Assert-GovernUniqueName -Participants $roster -Catalog $catalog -ToolServers $toolServers
$names = Get-GovernEnvironment -SubscriptionId $SubscriptionId -Suffix $Suffix
$environmentLabel = if ($Suffix) { $Suffix } else { 'demo' }

$gitLabToken = ''
if ($GitLabHost) {
    $gitLabToken = "$env:GITLAB_MCP_TOKEN"
    if (-not $gitLabToken) {
        $secureToken = Read-Host -Prompt "GitLab token for $GitLabHost (fine-grained personal access token with the MCP tool resource and Execute permission)" -AsSecureString
        $gitLabToken = [Net.NetworkCredential]::new('', $secureToken).Password
    }
    if (-not $gitLabToken) { throw 'Set the GITLAB_MCP_TOKEN environment variable, or enter a token, to federate the GitLab MCP server.' }
}

Write-GovernInfo "Preparing the Govern it demo for $($roster.Count) participant(s) in subscription $SubscriptionId..."
Register-GovernResourceProvider

# The hub never moves: the gateway URL is in every team project's connections.
$hubGroup = Get-GovernResourceGroup -SubscriptionId $SubscriptionId -Name $names.HubResourceGroupName
$region = $Location
$existingCapacities = @{}
if ($hubGroup) {
    $placed = @(Invoke-GovernAz -Arguments @('resource', 'list', '--resource-group', $names.HubResourceGroupName, '--subscription', $SubscriptionId, '--output', 'json') |
        Where-Object { $_['location'] -and $_['location'] -ne 'global' } |
        Sort-Object { $_['type'] -ne 'Microsoft.ApiManagement/aigateways' } | Select-Object -First 1)
    if ($placed.Count -gt 0) {
        $existingRegion = ("$($placed[0]['location'])" -replace '\s', '').ToLowerInvariant()
        if ($existingRegion -ne $Location) {
            if ($PSBoundParameters.ContainsKey('Location')) {
                throw "This demo environment already runs in $existingRegion, and its hub can't move. Rerun with -Location $existingRegion, or deploy a separate environment with -Suffix."
            }
            Write-Warning "This demo environment already runs in $existingRegion, so it stays there."
        }
        $region = $existingRegion
        $deploymentsPath = "/subscriptions/$SubscriptionId/resourceGroups/$($names.HubResourceGroupName)/providers/Microsoft.CognitiveServices/accounts/$($names.HubAccountName)/deployments?api-version=$GovernCognitiveApi"
        foreach ($deployment in Get-GovernArmList $deploymentsPath) {
            if ($deployment['sku']) { $existingCapacities[$deployment['name']] = [int]$deployment['sku']['capacity'] }
        }
    }
}
if ($region -notin $GovernRegions) { throw "Region $region is outside the EU regions this demo allows: $($GovernRegions -join ', ')." }

Write-GovernInfo "Checking $region for Azure AI Gateway, $($catalog.deploymentType) models and quota..."
$gatewayRegions = @(Get-GovernGatewayRegion)
if ($region -notin $gatewayRegions) {
    $others = @($GovernRegions | Where-Object { $_ -in $gatewayRegions -and $_ -ne $region })
    throw "Azure AI Gateway isn't available in $region for this subscription. Choose another EU region with -Location$(if ($others.Count -gt 0) { ', such as ' + ($others -join ' or ') })."
}
$offered = @(Get-GovernArmList "/subscriptions/$SubscriptionId/providers/Microsoft.CognitiveServices/locations/$region/models?api-version=$GovernCognitiveApi")
$missing = @(Get-GovernMissingModel -Catalog $catalog -AvailableModels $offered)
if ($missing.Count -gt 0) {
    throw "$region doesn't offer $($missing -join ', ') as $($catalog.deploymentType). Choose another EU region with -Location."
}
$usages = @{}
try {
    foreach ($usage in Get-GovernArmList "/subscriptions/$SubscriptionId/providers/Microsoft.CognitiveServices/locations/$region/usages?api-version=$GovernCognitiveApi") {
        if ($usage['name'] -and $usage['name']['value']) { $usages[$usage['name']['value']] = $usage }
    }
} catch {
    Write-Warning "Quota usage in $region couldn't be read, so each model requests its minimum capacity: $($_.Exception.Message)"
    $usages = $null
}
$plan = Get-GovernCapacityPlan -Catalog $catalog -ParticipantCount $roster.Count -Usages $usages -ExistingCapacities $existingCapacities
foreach ($warning in $plan.Warnings) { Write-Warning $warning }
if (-not $plan.Sufficient) {
    throw "Not enough $($catalog.deploymentType) quota in ${region}: $($plan.Reason). Request more quota (https://learn.microsoft.com/azure/foundry/how-to/quota), or choose another EU region with -Location."
}

$accountNames = @($names.HubAccountName) + @(0..($GovernMaxSpokeAccounts - 1) | ForEach-Object { Get-GovernSpokeAccountName -Suffix $names.HashSuffix -Index $_ })
try {
    $null = Invoke-GovernAccountPurge -SubscriptionId $SubscriptionId -AccountNames $accountNames
} catch {
    Write-Warning "Soft-deleted Foundry accounts couldn't be checked or purged: $($_.Exception.Message)"
}

$hubScope = "/subscriptions/$SubscriptionId/resourceGroups/$($names.HubResourceGroupName)"
if (-not $hubGroup) {
    $null = Invoke-GovernAz -Arguments @('group', 'create', '--name', $names.HubResourceGroupName, '--location', $region,
        '--tags', 'workload=govern-it', "environment=$environmentLabel", 'team=platform', "cost-center=$($catalog.platform.costCenter)",
        '--subscription', $SubscriptionId, '--output', 'none')
}
# Reader grants that already exist, made by this script or anyone else, are left alone so a rerun can't collide.
$existingReaders = @(Invoke-GovernAz -Arguments @('role', 'assignment', 'list', '--scope', $hubScope, '--role', $readerRoleId,
        '--subscription', $SubscriptionId, '--output', 'json') |
    Where-Object { "$($_['scope'])" -ieq $hubScope -and [string]::IsNullOrWhiteSpace("$($_['condition'])") } |
    ForEach-Object { "$($_['principalId'])".ToLowerInvariant() })

# The HR tools key stays the same across runs: a container app only reads a changed secret after a restart.
$appPath = "$hubScope/providers/Microsoft.App/containerApps/$($names.HrToolsAppName)"
$hrToolsKey = ''
$restartHrTools = $false
if ($hubGroup) {
    try {
        $secrets = Invoke-GovernAz -Arguments @('rest', '--method', 'post', '--url', "$($appPath)/listSecrets?api-version=$containerAppsApi", '--output', 'json') -AllowNotFound
        if ($secrets -is [Collections.IDictionary]) {
            $hrToolsKey = "$(@($secrets['value'] | Where-Object { $_['name'] -eq 'gateway-key' } | ForEach-Object { $_['value'] }) | Select-Object -First 1)"
            $restartHrTools = -not $hrToolsKey
        }
    } catch {
        Write-Warning "The HR tools key couldn't be read, so the HR tools app gets a new key and restarts: $($_.Exception.Message)"
        $restartHrTools = $true
    }
}
if (-not $hrToolsKey) { $hrToolsKey = Get-GovernRandomKey }

$hubParameters = @{
    location = $region
    gatewayName = $names.GatewayName
    hubAccountName = $names.HubAccountName
    logAnalyticsName = $names.LogAnalyticsName
    appInsightsName = $names.AppInsightsName
    containerEnvironmentName = $names.ContainerEnvironmentName
    hrToolsAppName = $names.HrToolsAppName
    readerObjectIds = [object[]]@($roster | ForEach-Object { $_.ObjectId } | Where-Object { $_ -notin $existingReaders })
    capacities = $plan.Capacities
    hrToolsGatewayKey = $hrToolsKey
    enableInstantAccess = [bool]$EnableInstantAccess
    enableLearnMcp = -not $NoLearnMcp
    gitLabHost = $GitLabHost
    gitLabToken = $gitLabToken
    tags = [ordered]@{ workload = 'govern-it'; environment = $environmentLabel }
}
# Preflight rejects a guardrail that references a blocklist that doesn't exist yet, even when the same deployment
# creates it. So a new hub deploys once without the reference, then once with it.
$blocklistPath = "$hubScope/providers/Microsoft.CognitiveServices/accounts/$($names.HubAccountName)/raiBlocklists/govern-pii-patterns?api-version=$GovernCognitiveApi"
$blocklistReady = $null -ne (Invoke-GovernAz -Arguments @('rest', '--method', 'get', '--url', $blocklistPath, '--output', 'json') -AllowNotFound)
$hubParameters.attachPiiBlocklist = $blocklistReady
Write-GovernInfo "Deploying the hub in $region with the AI Gateway, central models, guardrail and HR tools (about 5 to 10 minutes)..."
$hub = Invoke-GovernDeployment -ResourceGroupName $names.HubResourceGroupName -Name "govern-hub-$stamp" -TemplateFile (Join-Path $infra 'hub.bicep') -Parameters $hubParameters
if (-not $blocklistReady) {
    Write-GovernInfo 'Attaching the PII blocklist to the central guardrail, now that the blocklist exists (about 5 minutes)...'
    $hubParameters.attachPiiBlocklist = $true
    $hub = Invoke-GovernDeployment -ResourceGroupName $names.HubResourceGroupName -Name "govern-hub-$stamp-pii" -TemplateFile (Join-Path $infra 'hub.bicep') -Parameters $hubParameters
}
foreach ($key in 'gatewayName', 'gatewayId', 'gatewayLocation', 'gatewayUrl', 'gatewayPrincipalId', 'hubAccountName', 'appInsightsId') {
    if ([string]::IsNullOrWhiteSpace("$($hub[$key])")) { throw "The hub deployment returned no $key output." }
}
if ($restartHrTools) { Invoke-GovernHrToolsRestart }

# The spoke account count is fixed on the first run and kept in a tag, so later runs never move a project.
$spokesGroup = Get-GovernResourceGroup -SubscriptionId $SubscriptionId -Name $names.SpokesResourceGroupName
$currentTag = ''
if ($spokesGroup -and $spokesGroup['tags']) { $currentTag = "$($spokesGroup['tags']['govern-spoke-accounts'])" }
$accountCount = 0
$null = [int]::TryParse($currentTag, [ref]$accountCount)
if ($accountCount -lt 1 -or $accountCount -gt $GovernMaxSpokeAccounts) {
    $accountCount = Get-GovernSpokeAccountCount $roster.Count
    if ($spokesGroup) {
        $indexes = @(Invoke-GovernAz -Arguments @('resource', 'list', '--resource-group', $names.SpokesResourceGroupName,
                '--resource-type', 'Microsoft.CognitiveServices/accounts', '--subscription', $SubscriptionId, '--output', 'json') |
            ForEach-Object { if ("$($_['name'])" -match "^govern-spoke-(\d{2})-$($names.HashSuffix)$") { [int]$Matches[1] } })
        if ($indexes.Count -gt 0) { $accountCount = [int](($indexes | Measure-Object -Maximum).Maximum) + 1 }
    }
}
if (-not $spokesGroup) {
    $null = Invoke-GovernAz -Arguments @('group', 'create', '--name', $names.SpokesResourceGroupName, '--location', $region,
        '--tags', 'workload=govern-it', "environment=$environmentLabel", "govern-spoke-accounts=$accountCount",
        '--subscription', $SubscriptionId, '--output', 'none')
} elseif ($currentTag -ne "$accountCount") {
    $null = Invoke-GovernAz -Arguments @('tag', 'update', '--resource-id', $spokesGroup['id'], '--operation', 'Merge',
        '--tags', "govern-spoke-accounts=$accountCount", '--output', 'none')
}

$buckets = Get-GovernSpokeBucket -Participants $roster -AccountCount $accountCount
$largest = ($buckets | ForEach-Object { $_.Count } | Measure-Object -Maximum).Maximum
if ($largest -gt 120) {
    throw "A spoke account would hold $largest participants, but at most 120 fit (250 projects per Foundry resource). Deploy the rest as a separate environment with -Suffix."
}
$accountList = [object[]]@(for ($i = 0; $i -lt $accountCount; $i++) { Get-GovernSpokeAccountName -Suffix $names.HashSuffix -Index $i })
Write-GovernInfo "Deploying $($roster.Count * 2) team projects in $accountCount spoke account(s), with their gateway connections and roles (about 5 minutes)..."
$spokes = Invoke-GovernDeployment -ResourceGroupName $names.SpokesResourceGroupName -Name "govern-spokes-$stamp" -TemplateFile (Join-Path $infra 'spokes.bicep') -Parameters @{
    location = $region
    hubResourceGroupName = $names.HubResourceGroupName
    gatewayName = $hub.gatewayName
    gatewayId = $hub.gatewayId
    gatewayUrl = $hub.gatewayUrl
    gatewayLocation = $hub.gatewayLocation
    accountNames = $accountList
    buckets = $buckets
    enableInstantAccess = [bool]$EnableInstantAccess
    enabledToolServers = [object[]]$toolServers
    tags = [ordered]@{ workload = 'govern-it'; environment = $environmentLabel }
}

Write-GovernInfo 'Connecting the gateway telemetry to Application Insights (up to 10 minutes)...'
$telemetryReady = Connect-GovernTelemetry -HubOutputs $hub
Invoke-GovernSmartDetectionRemoval
Write-GovernInfo 'Setting the monthly Cost Management budgets...'
$budgetGroups = @(foreach ($group in $names.HubResourceGroupName, $names.SpokesResourceGroupName) { if (Invoke-GovernBudget -ResourceGroupName $group) { $group } })
$queryPath = ''
try {
    # The spokes deployment returns one array of projects per spoke account.
    $queryPath = Write-GovernChargebackQuery -Projects @($spokes['projects'] | ForEach-Object { $_ })
} catch {
    Write-Warning "The chargeback query wasn't written: $($_.Exception.Message)"
}

$rows = @(foreach ($person in $roster) {
    [pscustomobject]@{
        Participant = if ($person.UserPrincipalName) { $person.UserPrincipalName } else { $person.ObjectId }
        'HR project' = $person.Projects.hr
        'Engineering project' = $person.Projects.engineering
        'Spoke account' = $accountList[[int]($person.BucketSeed % $accountCount)]
    }
})
$learnState = if ($NoLearnMcp) { 'off' } else { 'on (external: its search queries go to learn.microsoft.com)' }
$gitLabState = if ($GitLabHost) { "on, read-only tools at $GitLabHost (external)" } else { 'off' }
$instantState = if ($EnableInstantAccess) { 'on (Auto and instant models appear in the team projects)' } else { 'off (no Auto model; agents use the gateway models)' }
$telemetryState = if ($telemetryReady) { 'Application Insights, payload capture off' } else { 'not configured; see the warning above' }
$alertState = if ($AlertEmail) { "alerts to $AlertEmail" } else { 'no alerts (pass -AlertEmail)' }
$budgetState = if ($budgetGroups.Count -gt 0) { "$MonthlyBudget a month on $($budgetGroups -join ' and '), $alertState" } else { 'not set; see the warning above' }
$summary = @"

Govern it demo ready in $region. Central models: $($catalog.deploymentType), processed in the EU Data Zone.

  AI Gateway             $($hub.gatewayName)
  Gateway URL            $($hub.gatewayUrl)
  Gateway resource ID    $($hub.gatewayId)
  Central Foundry        $($hub.hubAccountName)
  Hub resource group     $($names.HubResourceGroupName)
  Spokes resource group  $($names.SpokesResourceGroupName)
  Log Analytics          $($names.LogAnalyticsName)
  Subscription           $SubscriptionId

  AI Gateway portal      https://ai.gateway.azure.com
  Foundry portal         https://ai.azure.com

  Microsoft Learn MCP    $learnState
  GitLab MCP             $gitLabState
  Instant access         $instantState
  Telemetry              $telemetryState
  Budgets                $budgetState
  Chargeback query       $(if ($queryPath) { $queryPath } else { 'not written' })

Participants find their projects in the Foundry portal by searching for the project name:
"@
Write-GovernInfo $summary
Write-GovernInfo (($rows | Format-Table -AutoSize | Out-String -Width 220).TrimEnd())
