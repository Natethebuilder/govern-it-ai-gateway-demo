# Shared by deploy.ps1, cleanup.ps1 and the tests: deterministic names, pure planning logic and Azure CLI helpers.
# Names derive only from stable inputs (subscription, suffix, object IDs and user names), so every run agrees.

# EU regions where Azure AI Gateway runs. Every resource of the demo goes in one of them.
$script:GovernRegions = @('swedencentral', 'francecentral', 'northeurope', 'westeurope')
$script:GovernTeamPrefixes = [ordered]@{ hr = 'hr'; engineering = 'eng' }
# Connection names ('<project>-gateway', '<project>-<server>') have at most 33 characters, so after the longest team
# prefix ('eng-') and connection suffix ('-hr-tools') a user name part has 20.
$script:GovernMaxUserNameLength = 20
# Twelve participants (24 projects) per spoke account keeps per-account serialization short; 16 accounts at most
# stays well below the Foundry resources-per-region limit.
$script:GovernParticipantsPerAccount = 12
$script:GovernMaxSpokeAccounts = 16
$script:GovernCognitiveApi = '2025-06-01'

function Write-GovernInfo([string]$Message) {
    Write-Information -MessageData $Message -InformationAction Continue
}

function Get-GovernHash([string]$Value) {
    [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData([Text.Encoding]::UTF8.GetBytes($Value))).ToLowerInvariant()
}

function ConvertTo-GovernObjectId([string]$ObjectId) {
    $id = [guid]::Empty
    if ([string]::IsNullOrWhiteSpace($ObjectId) -or -not [guid]::TryParse($ObjectId.Trim(), [ref]$id) -or $id -eq [guid]::Empty) {
        throw "'$ObjectId' is not a Microsoft Entra object ID."
    }
    $id.ToString()
}

# Projects are named after the part of the participant's sign-in name before the @, in lower case.
function Get-GovernUserName([string]$UserPrincipalName) {
    if ([string]::IsNullOrWhiteSpace($UserPrincipalName)) { throw 'The participant has no user principal name.' }
    ($UserPrincipalName.Trim() -split '@')[0].ToLowerInvariant()
}

# A user name that is already short, lowercase and hyphenated is used as is. Any other becomes a sanitised prefix plus
# 4 hex characters of the participant's object ID hash: deterministic, and different for users whose names sanitise
# alike.
function ConvertTo-GovernUserPart([string]$UserName, [string]$ParticipantHash) {
    $max = $script:GovernMaxUserNameLength
    if ($UserName -cmatch "^[a-z0-9][a-z0-9-]{0,$($max - 1)}\z") { return $UserName }
    $prefix = ($UserName.ToLowerInvariant() -creplace '[^a-z0-9]+', '-').Trim('-')
    $prefix = $prefix.Substring(0, [Math]::Min($prefix.Length, $max - 5)).TrimEnd('-')
    if (-not $prefix) { $prefix = 'user' }
    "$prefix-$($ParticipantHash.Substring(0, 4))"
}

# One participant's two team projects. The bucket seed picks the spoke Foundry account from the object ID alone, so a
# participant's account doesn't depend on their name.
function Get-GovernParticipant([string]$ObjectId, [string]$UserName, [string]$UserPrincipalName = '') {
    $id = ConvertTo-GovernObjectId $ObjectId
    if ([string]::IsNullOrWhiteSpace($UserName)) { throw "Participant $id has no user name." }
    $hash = Get-GovernHash "govern-it/participant/$id"
    $part = ConvertTo-GovernUserPart -UserName $UserName -ParticipantHash $hash
    $projects = [ordered]@{}
    foreach ($team in $script:GovernTeamPrefixes.Keys) { $projects[$team] = "$($script:GovernTeamPrefixes[$team])-$part" }
    [ordered]@{
        ObjectId = $id
        UserName = $UserName
        UserPrincipalName = $UserPrincipalName
        Projects = $projects
        BucketSeed = [Convert]::ToUInt32($hash.Substring(10, 8), 16)
    }
}

# A participant given as '<user principal name>=<object ID>' needs no directory lookup, so a pipeline identity that
# can't read users can still deploy. Any other value returns nothing, and deploy.ps1 looks it up in Microsoft Entra ID.
function ConvertFrom-GovernParticipantPair([string]$Value) {
    if ($Value -notmatch '^(?<upn>[^=\s]+@[^=\s]+)=(?<id>[^=\s]+)$') { return $null }
    Get-GovernParticipant -ObjectId $Matches['id'] -UserName (Get-GovernUserName $Matches['upn']) -UserPrincipalName $Matches['upn']
}

# Resource names of one demo environment. The suffix separates environments in one subscription.
function Get-GovernEnvironment([string]$SubscriptionId, [string]$Suffix = '') {
    $subscription = $SubscriptionId.Trim().ToLowerInvariant()
    $seed = if ($Suffix) { "govern-it/hub/$subscription/$Suffix" } else { "govern-it/hub/$subscription" }
    $hash = Get-GovernHash $seed
    $tail = if ($Suffix) { "-$Suffix" } else { '' }
    $short = $hash.Substring(0, 13)
    [ordered]@{
        Suffix = $Suffix
        HashSuffix = $short
        HubResourceGroupName = "rg-govern-hub$tail"
        SpokesResourceGroupName = "rg-govern-spokes$tail"
        GatewayName = "aigw-govern-$($hash.Substring(0, 8))"
        HubAccountName = "govern-hub-$short"
        LogAnalyticsName = "log-govern-$short"
        AppInsightsName = "appi-govern-$short"
        ContainerEnvironmentName = "cae-govern-$short"
        HrToolsAppName = "hr-tools-$short"
        BudgetName = 'govern-demo-monthly'
    }
}

function Get-GovernSpokeAccountName([string]$Suffix, [int]$Index) {
    'govern-spoke-{0:D2}-{1}' -f $Index, $Suffix
}

function Get-GovernSpokeAccountCount([int]$ParticipantCount) {
    [Math]::Min($script:GovernMaxSpokeAccounts, [Math]::Max(1, [int][Math]::Ceiling($ParticipantCount / $script:GovernParticipantsPerAccount)))
}

# Connection names share one namespace per Foundry account, so each starts with its project's name.
function Get-GovernConnectionName([string]$ProjectName, [string[]]$ToolServers = @()) {
    "$ProjectName-gateway"
    foreach ($server in $ToolServers) { "$ProjectName-$server" }
}

# Stops before anything is deployed if two participants would share projects or a connection name is invalid.
function Assert-GovernUniqueName([object[]]$Participants, [hashtable]$Catalog, [string[]]$ToolServers) {
    $clashes = @($Participants | Group-Object { @($_.Projects.Values) -join ', ' } | Where-Object Count -gt 1 | ForEach-Object {
        $who = @($_.Group | ForEach-Object { if ($_.UserPrincipalName) { $_.UserPrincipalName } else { $_.ObjectId } })
        "$($_.Name) for $($who -join ' and ')"
    })
    if ($clashes.Count -gt 0) {
        throw "Every participant needs their own projects, but these participants would share them: $($clashes -join '; ')."
    }
    $names = @(foreach ($participant in $Participants) {
        foreach ($team in $Catalog.teams) {
            $servers = @($team.toolServers | Where-Object { $_ -in $ToolServers })
            Get-GovernConnectionName -ProjectName $participant.Projects[$team.id] -ToolServers $servers
        }
    })
    $invalid = @($names | Where-Object { $_ -cnotmatch '^[a-zA-Z0-9][a-zA-Z0-9_-]{2,32}$' })
    if ($invalid.Count -gt 0) {
        throw "These connection names aren't valid (3 to 33 letters, digits, hyphens or underscores): $($invalid -join ', ')."
    }
    $duplicates = @($names | Group-Object | Where-Object Count -gt 1 | ForEach-Object Name)
    if ($duplicates.Count -gt 0) { throw "These connection names would clash: $($duplicates -join ', ')." }
}

# Catalog models that a region doesn't offer with the catalog's deployment type, as '<model> <version>'.
function Get-GovernMissingModel([hashtable]$Catalog, [object[]]$AvailableModels) {
    foreach ($model in $Catalog.models) {
        $offered = @($AvailableModels | Where-Object {
            $_ -and $_['model'] -and $_['model']['name'] -eq $model.model -and $_['model']['version'] -eq $model.version -and
            @($_['model']['skus'] | Where-Object { $_ -and $_['name'] -eq $Catalog.deploymentType }).Count -gt 0
        })
        if ($offered.Count -eq 0) { "$($model.model) $($model.version)" }
    }
}

# Sizes each central deployment for the participants within the free quota of the catalog's deployment type. Capacity
# that an earlier run deployed counts as available and is never reduced, so adding participants keeps it.
function Get-GovernCapacityPlan([hashtable]$Catalog, [int]$ParticipantCount, [hashtable]$Usages, [hashtable]$ExistingCapacities = @{}) {
    $capacities = [ordered]@{}
    $warnings = [Collections.Generic.List[string]]::new()
    foreach ($model in $Catalog.models) {
        $desired = [int][Math]::Min($model.maximumCapacity, [Math]::Max($model.minimumCapacity, $model.capacityPerParticipant * $ParticipantCount))
        $existing = if ($ExistingCapacities.ContainsKey($model.deployment)) { [int]$ExistingCapacities[$model.deployment] } else { 0 }
        $quotaName = "OpenAI.$($Catalog.deploymentType).$($model.model)"
        $usage = if ($null -ne $Usages) { $Usages[$quotaName] } else { $null }
        if ($null -eq $usage) {
            if ($null -ne $Usages) { $warnings.Add("No $quotaName quota entry was found, so $($model.deployment) requests its minimum capacity.") }
            $capacity = [Math]::Max($existing, [int]$model.minimumCapacity)
        } else {
            $free = [double]$usage['limit'] - [double]$usage['currentValue'] + $existing
            $capacity = [int][Math]::Floor([Math]::Max($existing, [Math]::Min($desired, $free)))
        }
        if ($capacity -lt $model.minimumCapacity) {
            return @{
                Sufficient = $false
                Reason = "$quotaName has quota for $capacity of the $($model.minimumCapacity) capacity units (thousands of tokens per minute) that $($model.deployment) needs"
                Capacities = $capacities
                Warnings = $warnings
            }
        }
        if ($capacity -lt $desired) {
            $warnings.Add("$($model.deployment) gets $capacity capacity units instead of $desired for $ParticipantCount participants; request more $($Catalog.deploymentType) quota for heavy use.")
        }
        $capacities[$model.deployment] = [int]$capacity
    }
    @{ Sufficient = $true; Reason = ''; Capacities = $capacities; Warnings = $warnings }
}

# Spreads participants over the spoke accounts by their object ID. Returns one array of participants per account.
function Get-GovernSpokeBucket([object[]]$Participants, [int]$AccountCount) {
    $lists = [object[]]::new($AccountCount)
    for ($i = 0; $i -lt $AccountCount; $i++) { $lists[$i] = [Collections.Generic.List[object]]::new() }
    foreach ($participant in $Participants) {
        $lists[[int]($participant.BucketSeed % $AccountCount)].Add([ordered]@{
            objectId = $participant.ObjectId
            userName = $participant.UserName
            projects = $participant.Projects
        })
    }
    $buckets = [object[]]::new($AccountCount)
    for ($i = 0; $i -lt $AccountCount; $i++) { $buckets[$i] = [object[]]$lists[$i].ToArray() }
    , $buckets
}

# Runs az and returns its exit code, standard output and error output. Never throws for a failed command.
function Invoke-GovernAzRaw([string[]]$Arguments, [switch]$ShowWarnings) {
    # A failed az call must come back here with its exit code, whatever the caller's preferences.
    Set-Variable -Name PSNativeCommandUseErrorActionPreference -Value $false -Scope Local
    $argv = @(foreach ($argument in $Arguments) {
        # az is a batch file on Windows, where cmd.exe would split an unquoted argument at & or |.
        if ($IsWindows -and $argument -match '[&|<>^]' -and $argument -notmatch '^".*"$') { '"' + $argument + '"' } else { $argument }
    })
    if (-not $ShowWarnings) { $argv += '--only-show-errors' }
    $output = & az @argv 2>&1
    $exitCode = $LASTEXITCODE
    $stdout = [Collections.Generic.List[string]]::new()
    $stderr = [Collections.Generic.List[string]]::new()
    foreach ($line in @($output)) {
        if ($line -is [Management.Automation.ErrorRecord]) { $stderr.Add($line.ToString()) } else { $stdout.Add([string]$line) }
    }
    [pscustomobject]@{ ExitCode = $exitCode; Output = ($stdout -join "`n"); Errors = ($stderr -join "`n").Trim() }
}

function Test-GovernNotFound([string]$Text) {
    $Text -match '(?i)not ?found|\b404\b'
}

# Runs az and returns its parsed JSON output, or nothing without output. Throws with az's error text on failure, or
# returns nothing for a missing resource with -AllowNotFound.
function Invoke-GovernAz([string[]]$Arguments, [switch]$AllowNotFound) {
    $result = Invoke-GovernAzRaw -Arguments $Arguments
    if ($result.ExitCode -ne 0) {
        if ($AllowNotFound -and (Test-GovernNotFound $result.Errors)) { return $null }
        throw "az $(($Arguments | Select-Object -First 3) -join ' ') failed: $($result.Errors)"
    }
    if ([string]::IsNullOrWhiteSpace($result.Output)) { return $null }
    $result.Output | ConvertFrom-Json -AsHashtable -Depth 100
}

# Reads every page of an Azure Resource Manager list. A missing parent returns nothing.
function Get-GovernArmList([string]$Path) {
    $next = $Path
    while ($next) {
        $page = Invoke-GovernAz -Arguments @('rest', '--method', 'get', '--url', $next, '--output', 'json') -AllowNotFound
        if ($page -isnot [Collections.IDictionary]) { return }
        foreach ($item in @($page['value'])) { if ($null -ne $item) { $item } }
        $next = $page['nextLink']
    }
}

function Get-GovernAzAccount {
    if (-not (Get-Command -Name az -CommandType Application -ErrorAction SilentlyContinue)) {
        throw 'The Azure CLI (az) is not installed or not on PATH. Install it (https://aka.ms/installazurecli), or run this in Azure Cloud Shell.'
    }
    $result = Invoke-GovernAzRaw -Arguments @('account', 'show', '--output', 'json')
    if ($result.ExitCode -ne 0) { throw "Sign in to Azure first with 'az login'. $($result.Errors)" }
    $result.Output | ConvertFrom-Json -AsHashtable
}

function Get-GovernResourceGroup([string]$SubscriptionId, [string]$Name) {
    Invoke-GovernAz -Arguments @('group', 'show', '--name', $Name, '--subscription', $SubscriptionId, '--output', 'json') -AllowNotFound
}

# Writes ARM deployment parameters to a new file that only the current user can read: mode 0600 on macOS and Linux,
# and the per-user temporary folder on Windows. Secure values never appear on a command line. The caller deletes it.
function Write-GovernParameterFile([hashtable]$Parameters) {
    $document = [ordered]@{
        '$schema' = 'https://schema.management.azure.com/schemas/2019-04-01/deploymentParameters.json#'
        contentVersion = '1.0.0.0'
        parameters = [ordered]@{}
    }
    foreach ($name in @($Parameters.Keys | Sort-Object)) { $document.parameters[$name] = @{ value = $Parameters[$name] } }
    $path = Join-Path ([IO.Path]::GetTempPath()) "govern-$([guid]::NewGuid().ToString('N')).parameters.json"
    $options = [IO.FileStreamOptions]::new()
    $options.Mode = [IO.FileMode]::CreateNew
    $options.Access = [IO.FileAccess]::Write
    if (-not $IsWindows) { $options.UnixCreateMode = [IO.UnixFileMode]'UserRead, UserWrite' }
    $writer = [IO.StreamWriter]::new([IO.FileStream]::new($path, $options), [Text.UTF8Encoding]::new($false))
    try { $writer.Write(($document | ConvertTo-Json -Depth 50)) } finally { $writer.Dispose() }
    $path
}

function Get-GovernRandomKey {
    $bytes = [byte[]]::new(24)
    [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    [Convert]::ToHexString($bytes)
}

# Purges soft-deleted Foundry accounts with these names, so their names can be reused. Returns the purged names.
function Invoke-GovernAccountPurge([string]$SubscriptionId, [string[]]$AccountNames) {
    $purged = [Collections.Generic.List[string]]::new()
    foreach ($deleted in @(Invoke-GovernAz -Arguments @('cognitiveservices', 'account', 'list-deleted', '--subscription', $SubscriptionId, '--output', 'json'))) {
        if ($null -eq $deleted -or "$($deleted['name'])" -notin $AccountNames) { continue }
        if ("$($deleted['id'])" -notmatch '/resourceGroups/([^/]+)/deletedAccounts/') { continue }
        $resourceGroup = $Matches[1]
        Write-GovernInfo "Purging the soft-deleted Foundry account $($deleted['name'])..."
        $null = Invoke-GovernAz -Arguments @('cognitiveservices', 'account', 'purge', '--name', $deleted['name'],
            '--resource-group', $resourceGroup, '--location', $deleted['location'], '--subscription', $SubscriptionId)
        $purged.Add($deleted['name'])
    }
    , $purged.ToArray()
}
