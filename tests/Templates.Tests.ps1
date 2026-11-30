BeforeAll {
    $script:Root = Split-Path -Parent $PSScriptRoot
    $script:Infra = Join-Path $script:Root 'infra'
    $script:Catalog = Get-Content -LiteralPath (Join-Path $script:Infra 'catalog.json') -Raw | ConvertFrom-Json -AsHashtable
    $script:EuRegions = @('swedencentral', 'francecentral', 'northeurope', 'westeurope')
    $script:Templates = @{}
    $script:Diagnostics = @{}
    foreach ($name in 'hub', 'spokes', 'spoke-account', 'spoke-project', 'gateway-roles', 'telemetry', 'budget') {
        $file = Join-Path $script:Infra "$name.bicep"
        $compiled = Join-Path $TestDrive "$name.json"
        $build = @(& az bicep build --file $file --outfile $compiled 2>&1 | ForEach-Object { "$_" })
        if ($LASTEXITCODE -ne 0) { throw "Bicep build of $name failed: $($build -join [Environment]::NewLine)" }
        $lint = @(& az bicep lint --file $file 2>&1 | ForEach-Object { "$_" })
        $script:Diagnostics[$name] = @($build + $lint | Where-Object { $_ -match '\(\d+,\d+\)\s*:\s*(Warning|Error)\s' })
        $text = Get-Content -LiteralPath $compiled -Raw
        $script:Templates[$name] = @{ Text = $text; Arm = ($text | ConvertFrom-Json -AsHashtable) }
    }

    function Get-TemplateResource([string]$Template, [string]$Type) {
        $resources = $script:Templates[$Template].Arm['resources']
        if ($resources -is [Collections.IDictionary]) { $resources = @($resources.Values) }
        @($resources | Where-Object { $_['type'] -eq $Type })
    }

    function Get-RoleGrant([string]$Template) {
        $arm = $script:Templates[$Template].Arm
        foreach ($grant in Get-TemplateResource $Template 'Microsoft.Authorization/roleAssignments') {
            $role = "$($grant['properties']['roleDefinitionId'])"
            if ($role -match "^\[variables\('([^']+)'\)\]$") { $role = "$($arm['variables'][$Matches[1]])" }
            [pscustomobject]@{
                Role = [regex]::Match($role, '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}').Value
                Principal = "$($grant['properties']['principalId'])"
                PrincipalType = "$($grant['properties']['principalType'])"
                Scope = "$($grant['scope'])"
                Count = if ($grant['copy']) { "$($grant['copy']['count'])" } else { '' }
            }
        }
    }
}

Describe 'Bicep templates' {
    It '<_> builds and lints without warnings' -ForEach @('hub', 'spokes', 'spoke-account', 'spoke-project', 'gateway-roles', 'telemetry', 'budget') {
        $script:Diagnostics[$_] | Should -BeNullOrEmpty
    }

    It 'suppresses BCP081 only on AI Gateway types, and BCP036 only on project managed identity connections' {
        foreach ($file in Get-ChildItem -LiteralPath $script:Infra -Filter '*.bicep') {
            $lines = @(Get-Content -LiteralPath $file.FullName)
            for ($i = 0; $i -lt $lines.Count; $i++) {
                if ($lines[$i] -notmatch 'disable-next-line') { continue }
                $because = "$($file.Name) line $($i + 1)"
                $lines[$i].Trim() | Should -BeIn @('#disable-next-line BCP081', '#disable-next-line BCP036') -Because $because
                if ($lines[$i] -match 'BCP081') { $lines[$i + 1] | Should -Match "'Microsoft\.ApiManagement/aigateways" -Because $because }
                if ($lines[$i] -match 'BCP036') { $lines[$i + 1] | Should -Match "authType: 'ProjectManagedIdentity'" -Because $because }
            }
        }
    }

    It 'keeps every resource in the one EU region of the deployment' {
        $script:Templates['hub'].Arm['parameters']['location']['allowedValues'] | Should -Be $script:EuRegions
        $script:Templates['spokes'].Arm['parameters']['location']['allowedValues'] | Should -Be $script:EuRegions
        foreach ($template in 'hub', 'spoke-account', 'spoke-project') {
            $resources = $script:Templates[$template].Arm['resources']
            if ($resources -is [Collections.IDictionary]) { $resources = @($resources.Values) }
            foreach ($resource in $resources) {
                if ($resource.ContainsKey('location')) {
                    $resource['location'] | Should -BeExactly "[parameters('location')]" -Because "$template $($resource['type'])"
                }
            }
        }
    }

    It 'deploys the central models as DataZoneStandard behind the guardrail with the PII blocklist' {
        $script:Catalog['deploymentType'] | Should -BeExactly 'DataZoneStandard'
        $script:Templates['hub'].Text | Should -Not -Match 'GlobalStandard'
        $deployments = @(Get-TemplateResource 'hub' 'Microsoft.CognitiveServices/accounts/deployments')
        $deployments.Count | Should -Be 1
        "$($deployments[0]['sku']['name'])" | Should -Match 'deploymentType'
        "$($deployments[0]['properties']['raiPolicyName'])" | Should -Match 'govern-central-guardrail'
        $deployments[0]['copy']['mode'] | Should -Be 'serial'
        $deployments[0]['copy']['batchSize'] | Should -Be 1
        $hubArm = $script:Templates['hub'].Arm
        $hubArm['parameters']['attachPiiBlocklist']['defaultValue'] | Should -BeTrue
        $guardrail = @(Get-TemplateResource 'hub' 'Microsoft.CognitiveServices/accounts/raiPolicies')[0]
        $guardrail['properties']['customBlocklists'] | Should -BeExactly "[if(parameters('attachPiiBlocklist'), variables('piiBlocklists'), createArray())]"
        $hubArm['variables']['piiBlocklists'][0]['source'] | Should -Be 'Completion'
        $patterns = Get-Content -LiteralPath (Join-Path $script:Infra 'pii-patterns.json') -Raw | ConvertFrom-Json
        foreach ($sample in 'jordan.lee@contoso.example', '+31 20 555 0134') {
            @($patterns | Where-Object { $sample -match $_.pattern }).Count | Should -Be 1 -Because "$sample is personal data"
        }
        'The leave policy allows 25 days per year.' | Should -Not -Match ($patterns.pattern -join '|')
    }

    It 'turns off instant access on the hub and spoke accounts unless enableInstantAccess is set' {
        foreach ($template in 'hub', 'spoke-account') {
            $account = @(Get-TemplateResource $template 'Microsoft.CognitiveServices/accounts')[0]
            $account['apiVersion'] | Should -BeExactly '2026-01-15-preview'
            "$($account['properties'])" | Should -Match "variables\('instantSettings'\)"
            $settings = "$($script:Templates[$template].Arm['variables']['instantSettings'])"
            $settings | Should -Match "parameters\('enableInstantAccess'\)"
            $settings | Should -Match "'raiPolicyName', 'Microsoft\.DefaultV2'"
            $settings | Should -Match "'modelAllowList', createArray\(\)"
        }
        $script:Templates['hub'].Arm['parameters']['enableInstantAccess']['defaultValue'] | Should -BeFalse
        $script:Templates['spokes'].Arm['parameters']['enableInstantAccess']['defaultValue'] | Should -BeFalse
    }

    It 'gives participants Reader on the hub and their spoke account, and Foundry User on their own projects only' {
        $reader = 'acdd72a7-3385-48ef-bd42-f606fba81ae7'
        $foundryUser = '53ca6127-db72-4b80-b1b0-d745d6d5456d'
        $hubUsers = @(Get-RoleGrant 'hub' | Where-Object PrincipalType -eq 'User')
        $hubUsers.Count | Should -Be 1
        $hubUsers[0].Role | Should -Be $reader
        $hubUsers[0].Scope | Should -BeNullOrEmpty -Because 'Reader applies to the hub resource group'
        $hubUsers[0].Count | Should -Match 'readerObjectIds'
        $accountUsers = @(Get-RoleGrant 'spoke-account' | Where-Object PrincipalType -eq 'User')
        $accountUsers.Count | Should -Be 1
        $accountUsers[0].Role | Should -Be $reader
        $accountUsers[0].Scope | Should -Match 'Microsoft.CognitiveServices/accounts'
        $projectUsers = @(Get-RoleGrant 'spoke-project' | Where-Object PrincipalType -eq 'User')
        $projectUsers.Count | Should -Be 1
        $projectUsers[0].Role | Should -Be $foundryUser
        $projectUsers[0].Scope | Should -Match 'Microsoft.CognitiveServices/accounts/projects'
        $projectUsers[0].Principal | Should -Match "parameters\('participantObjectId'\)"
        $privileged = @('8e3af657-a8ff-443c-a75c-2fe8c4bcb635', 'b24988ac-6180-42a0-ab88-20f7382dd24c',
            '18d7d88d-d35e-4fb5-a5c3-7773c20a72d9', 'f58310d9-a9f6-439a-9e8d-f62e7b41a168')
        foreach ($template in @($script:Templates.Keys)) {
            @(Get-RoleGrant $template | Where-Object { $_.Role -in $privileged }).Count | Should -Be 0 -Because $template
        }
    }

    It 'lets each project identity call only its team aliases and MCP servers' {
        $grants = @(Get-RoleGrant 'gateway-roles')
        $grants.Count | Should -Be 2
        @($grants | Where-Object Role -eq 'a6b68e3d-a1f0-4c60-8678-237c050cf4ea')[0].Scope | Should -Match 'aigateways/workspaces/aliases'
        @($grants | Where-Object Role -eq 'dce03f8d-857f-4e40-a90d-67770fa6ecd2')[0].Scope | Should -Match 'aigateways/workspaces/toolServers'
        foreach ($grant in $grants) { $grant.PrincipalType | Should -Be 'ServicePrincipal' }

        $aliases = @($script:Catalog['aliases'] | ForEach-Object { $_['name'] })
        $servers = @(Get-TemplateResource 'hub' 'Microsoft.ApiManagement/aigateways/workspaces/toolServers' |
            ForEach-Object { $_['name'] -replace "^.*'([^']+)'\)\]$", '$1' })
        @($servers | Sort-Object) | Should -Be @('gitlab', 'hr-tools', 'learn')
        foreach ($team in $script:Catalog['teams']) {
            $team['aliases'] | Should -Not -Contain 'premium-chat'
            foreach ($alias in $team['visibleAliases']) { $alias | Should -BeIn $aliases }
            foreach ($alias in $team['aliases']) { $alias | Should -BeIn $team['visibleAliases'] }
            foreach ($server in $team['toolServers']) { $server | Should -BeIn $servers }
        }
        $engineering = @($script:Catalog['teams'] | Where-Object { $_['id'] -eq 'engineering' })[0]
        $engineering['aliases'] | Should -Not -Contain 'hr-chat'
        $engineering['visibleAliases'] | Should -Contain 'hr-chat'
        $engineering['toolServers'] | Should -Not -Contain 'hr-tools'
        @($script:Catalog['teams'] | Where-Object { $_['id'] -eq 'hr' })[0]['toolServers'] | Should -Not -Contain 'gitlab'

        $connections = @(Get-TemplateResource 'spoke-project' 'Microsoft.CognitiveServices/accounts/projects/connections')
        $connections.Count | Should -Be 2
        foreach ($connection in $connections) {
            $connection['properties']['authType'] | Should -Be 'ProjectManagedIdentity'
            $connection['properties'].Keys | Should -Not -Contain 'credentials'
        }
        $model = @($connections | Where-Object { $_['properties']['category'] -eq 'ApiManagement' })[0]
        $tools = @($connections | Where-Object { $_['properties']['category'] -eq 'RemoteTool' })[0]
        $model['properties']['audience'] | Should -Be 'https://azure-api.net/aigateway'
        $tools['properties']['audience'] | Should -Be 'https://ai.gateway.azure.com'
        "$($tools['copy']['count'])" | Should -Match "variables\('toolServers'\)"
        "$($script:Templates['spoke-project'].Arm['variables']['toolServers'])" | Should -Match "parameters\('enabledToolServers'\)"
    }

    It 'names each connection after its project, so names are unique in a shared Foundry account' {
        $arm = $script:Templates['spoke-project'].Arm
        $arm['variables']['modelConnectionName'] | Should -BeExactly "[format('{0}-gateway', parameters('projectName'))]"
        $tools = @(Get-TemplateResource 'spoke-project' 'Microsoft.CognitiveServices/accounts/projects/connections' |
            Where-Object { $_['properties']['category'] -eq 'RemoteTool' })[0]
        $tools['name'] | Should -Match ([regex]::Escape("format('{0}-{1}', parameters('projectName'), variables('toolServers')[copyIndex()])"))
    }

    It 'blocks write tools centrally and keeps backend credentials out of outputs' {
        $hubArm = $script:Templates['hub'].Arm
        $servers = @(Get-TemplateResource 'hub' 'Microsoft.ApiManagement/aigateways/workspaces/toolServers')
        $hr = @($servers | Where-Object { $_['name'] -match "'hr-tools'" })[0]
        $hr['properties']['blockList'] | Should -Be @('hr_update_salary')
        $hr['properties']['endpoints'][0]['authentication']['headers'][0]['value'] | Should -Be "[parameters('hrToolsGatewayKey')]"
        $learn = @($servers | Where-Object { $_['name'] -match "'learn'" })[0]
        $learn['condition'] | Should -Be "[parameters('enableLearnMcp')]"
        $learn['properties']['blockList'] | Should -Be @('*code_sample*')
        $gitLab = @($servers | Where-Object { $_['name'] -match "'gitlab'" })[0]
        "$($gitLab['condition'])" | Should -Match "parameters\('gitLabHost'\)"
        "$($gitLab['properties']['allowList'])" | Should -Match 'readTools'
        "$($gitLab['properties']['allowList'])" | Should -Match 'grantableTools'
        "$($gitLab['properties']['blockList'])" | Should -Match 'blockedTools'
        "$($gitLab['properties']['blockList'])" | Should -Match 'grantableTools'
        $hubArm['parameters']['hrToolsGatewayKey']['type'] | Should -Be 'securestring'
        $hubArm['parameters']['gitLabToken']['type'] | Should -Be 'securestring'
        $writeVerbs = 'save', 'add', 'create', 'delete', 'accept', 'apply', 'fork', 'link', 'manage', 'start', 'send', 'attach'
        foreach ($tool in $script:Catalog['gitlab']['readTools']) {
            ($tool -split '_')[0] | Should -Not -BeIn $writeVerbs -Because "$tool must be read-only"
        }
        # Grantable write tools are allowed but blocked: agents see them, and the gateway refuses each call until the
        # platform team unblocks the tool. No catalog block pattern may match one, so that unblocking takes one change.
        $grantable = @($script:Catalog['gitlab']['grantableTools'])
        foreach ($tool in $grantable) {
            ($tool -split '_')[0] | Should -BeIn $writeVerbs -Because "$tool is a write tool that the platform team grants"
            $tool | Should -Not -BeIn $script:Catalog['gitlab']['readTools']
            foreach ($pattern in $script:Catalog['gitlab']['blockedTools']) { "gitlab_$tool" | Should -Not -BeLike $pattern }
        }
        "$($gitLab['properties']['endpoints'][0]['authentication']['headers'][1]['value'])" | Should -Match 'grantableTools'
        foreach ($verb in $writeVerbs) {
            if (-not ($grantable | Where-Object { ($_ -split '_')[0] -eq $verb })) {
                "gitlab_$($verb)_*" | Should -BeIn $script:Catalog['gitlab']['blockedTools']
            }
        }
        $exporter = @(Get-TemplateResource 'telemetry' 'Microsoft.ApiManagement/aigateways/workspaces/telemetryExporters')[0]
        $exporter['properties']['payloadCapture'] | Should -BeFalse
        foreach ($template in @($script:Templates.Keys)) {
            $script:Templates[$template].Text | Should -Not -Match 'listKeys|listSecrets|listCredentials' -Because $template
            ($script:Templates[$template].Arm['outputs'] | ConvertTo-Json -Depth 10) | Should -Not -Match 'hrToolsGatewayKey|gitLabToken' -Because $template
        }
    }

    It 'tags the platform and each team project with their team and cost centre' {
        "$($script:Templates['hub'].Arm['variables']['hubTags'])" | Should -Match "'cost-center'"
        $project = @(Get-TemplateResource 'spoke-project' 'Microsoft.CognitiveServices/accounts/projects')[0]
        "$($project['tags'])" | Should -Match "'team', parameters\('teamId'\)"
        "$($project['tags'])" | Should -Match "'cost-center'"
        foreach ($team in $script:Catalog['teams']) { $team['costCenter'] | Should -Match '^CC-\d{4}$' }
    }

    It 'sets a monthly cost budget, with alerts only when an email address is given' {
        $budget = @(Get-TemplateResource 'budget' 'Microsoft.Consumption/budgets')[0]
        $budget['properties']['timeGrain'] | Should -Be 'Monthly'
        $budget['properties']['category'] | Should -Be 'Cost'
        "$($budget['properties']['notifications'])" | Should -Match "empty\(parameters\('alertEmails'\)\)"
    }

    It 'returns each team project and its managed identity for the chargeback query' {
        $script:Templates['spokes'].Arm['outputs']['projects']['type'] | Should -Be 'array'
        $script:Templates['spoke-account'].Arm['outputs']['projects']['type'] | Should -Be 'array'
    }
}
