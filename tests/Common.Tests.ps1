BeforeAll {
    $script:Root = Split-Path -Parent $PSScriptRoot
    . (Join-Path $script:Root 'scripts/govern-common.ps1')
    $script:Catalog = Get-Content -LiteralPath (Join-Path $script:Root 'infra/catalog.json') -Raw | ConvertFrom-Json -AsHashtable
    $script:ObjectId = '00000000-0000-0000-0000-000000000015'
    $script:Code = (Get-GovernHash "govern-it/participant/$script:ObjectId").Substring(0, 4)

    function Get-TestUsage([int]$Free) {
        $usages = @{}
        foreach ($model in $script:Catalog['models']) {
            $usages["OpenAI.DataZoneStandard.$($model['model'])"] = @{ limit = $Free; currentValue = 0 }
        }
        $usages
    }
}

Describe 'Project names' {
    It 'uses a user name that is already valid' {
        $participant = Get-GovernParticipant -ObjectId $script:ObjectId -UserName 'nathan'
        $participant.Projects.hr | Should -BeExactly 'hr-nathan'
        $participant.Projects.engineering | Should -BeExactly 'eng-nathan'
    }

    It 'takes the lowercase part of the sign-in name before the @' {
        Get-GovernUserName 'Nathan@Contoso.com' | Should -BeExactly 'nathan'
        Get-GovernUserName 'alex_fabrikam.com#EXT#@contoso.onmicrosoft.com' | Should -BeExactly 'alex_fabrikam.com#ext#'
    }

    It 'takes a participant given as upn=objectId without a directory lookup' {
        $participant = ConvertFrom-GovernParticipantPair "Nathan@Contoso.com=$script:ObjectId"
        $participant.ObjectId | Should -BeExactly $script:ObjectId
        $participant.UserPrincipalName | Should -BeExactly 'Nathan@Contoso.com'
        $participant.Projects.hr | Should -BeExactly 'hr-nathan'
        ConvertFrom-GovernParticipantPair 'nathan@contoso.com' | Should -BeNullOrEmpty
        ConvertFrom-GovernParticipantPair $script:ObjectId | Should -BeNullOrEmpty
        { ConvertFrom-GovernParticipantPair 'nathan@contoso.com=not-an-id' } | Should -Throw '*object ID*'
    }

    It 'shortens a user name with <Case> to a sanitised prefix and 4 hex characters of the object ID hash' -ForEach @(
        @{ Case = 'dots'; UserName = 'jordan.lee'; Part = 'jordan-lee' }
        @{ Case = 'upper case'; UserName = 'Labuser-0015'; Part = 'labuser-0015' }
        @{ Case = 'more than 20 characters'; UserName = 'labuser-0015-contractor'; Part = 'labuser-0015-co' }
        @{ Case = 'a hyphen where it is cut'; UserName = 'maria-josefina-garcia'; Part = 'maria-josefina' }
        @{ Case = 'repeated and edge separators'; UserName = '-jordan..lee_'; Part = 'jordan-lee' }
        @{ Case = 'only non-ASCII letters'; UserName = "$([char]0xC5)$([char]0xD8)"; Part = 'user' }
        @{ Case = 'a guest account suffix'; UserName = 'alex_fabrikam.com#ext#'; Part = 'alex-fabrikam-c' }
    ) {
        $participant = Get-GovernParticipant -ObjectId $script:ObjectId -UserName $UserName
        $participant.Projects.hr | Should -BeExactly "hr-$Part-$script:Code"
        $participant.Projects.engineering | Should -BeExactly "eng-$Part-$script:Code"
        "$Part-$script:Code".Length | Should -BeLessOrEqual 20
    }

    It 'keeps a participant in the spoke account that their object ID picks, whatever their user name' {
        (Get-GovernParticipant -ObjectId $script:ObjectId -UserName 'renamed.user').BucketSeed |
            Should -Be (Get-GovernParticipant -ObjectId $script:ObjectId -UserName 'nathan').BucketSeed
    }

    It 'stops before deploying when two participants would share projects' {
        $first = Get-GovernParticipant -ObjectId '00000000-0000-0000-0000-000000000001' -UserName 'sam' -UserPrincipalName 'sam@contoso.com'
        $second = Get-GovernParticipant -ObjectId '00000000-0000-0000-0000-000000000002' -UserName 'sam' -UserPrincipalName 'sam@contoso.nl'
        { Assert-GovernUniqueName -Participants @($first, $second) -Catalog $script:Catalog -ToolServers @('learn', 'hr-tools') } |
            Should -Throw '*sam@contoso.com and sam@contoso.nl*'
    }

    It 'keeps every connection name valid for the longest user name and every MCP server' {
        $longest = Get-GovernParticipant -ObjectId $script:ObjectId -UserName ('a' * 20)
        $longest.Projects.engineering | Should -BeExactly ('eng-' + ('a' * 20))
        { Assert-GovernUniqueName -Participants @($longest) -Catalog $script:Catalog -ToolServers @('learn', 'hr-tools', 'gitlab') } |
            Should -Not -Throw
        $names = @(foreach ($team in $script:Catalog['teams']) {
            Get-GovernConnectionName -ProjectName $longest.Projects[$team['id']] -ToolServers $team['toolServers']
        })
        $names.Count | Should -Be 6
        foreach ($name in $names) { $name.Length | Should -BeLessOrEqual 33 -Because $name }
    }
}

Describe 'Environment names' {
    It 'adds the suffix to the resource groups and changes every globally unique name' {
        $standard = Get-GovernEnvironment -SubscriptionId '00000000-0000-0000-0000-0000000000AA'
        $rehearsal = Get-GovernEnvironment -SubscriptionId '00000000-0000-0000-0000-0000000000aa' -Suffix 'rehearsal'
        $standard.HubResourceGroupName | Should -BeExactly 'rg-govern-hub'
        $standard.SpokesResourceGroupName | Should -BeExactly 'rg-govern-spokes'
        $rehearsal.HubResourceGroupName | Should -BeExactly 'rg-govern-hub-rehearsal'
        $rehearsal.SpokesResourceGroupName | Should -BeExactly 'rg-govern-spokes-rehearsal'
        $rehearsal.GatewayName | Should -Not -Be $standard.GatewayName
        $rehearsal.HubAccountName | Should -Not -Be $standard.HubAccountName
        $standard.GatewayName.Length | Should -BeLessOrEqual 24
        $standard.HrToolsAppName.Length | Should -BeLessOrEqual 32
        (Get-GovernEnvironment -SubscriptionId '00000000-0000-0000-0000-0000000000aa').GatewayName | Should -BeExactly $standard.GatewayName
        Get-GovernSpokeAccountName -Suffix $standard.HashSuffix -Index 3 | Should -BeExactly "govern-spoke-03-$($standard.HashSuffix)"
    }
}

Describe 'Region checks' {
    It 'sizes each model from the DataZoneStandard quota for the participants' {
        $plan = Get-GovernCapacityPlan -Catalog $script:Catalog -ParticipantCount 20 -Usages (Get-TestUsage 1000)
        $plan.Sufficient | Should -BeTrue
        $plan.Capacities['gpt-5-mini'] | Should -Be 80
        $plan.Capacities['gpt-5.1'] | Should -Be 40
        $plan.Capacities['gpt-5.4'] | Should -Be 10
    }

    It 'fails with the quota name when the free quota is below a minimum' {
        $plan = Get-GovernCapacityPlan -Catalog $script:Catalog -ParticipantCount 1 -Usages (Get-TestUsage 5)
        $plan.Sufficient | Should -BeFalse
        $plan.Reason | Should -Match 'OpenAI\.DataZoneStandard\.gpt-5-mini'
    }

    It 'never reduces the capacity that an earlier run deployed' {
        $plan = Get-GovernCapacityPlan -Catalog $script:Catalog -ParticipantCount 1 -Usages (Get-TestUsage 0) `
            -ExistingCapacities @{ 'gpt-5-mini' = 120; 'gpt-5.1' = 40; 'gpt-5.4' = 10 }
        $plan.Sufficient | Should -BeTrue
        $plan.Capacities['gpt-5-mini'] | Should -Be 120
        $plan.Capacities['gpt-5.1'] | Should -Be 40
    }

    It 'reports a model that the region does not offer as DataZoneStandard' {
        $offered = @(foreach ($model in $script:Catalog['models']) {
            $sku = if ($model['model'] -eq 'gpt-5-mini') { 'GlobalStandard' } else { 'DataZoneStandard' }
            @{ model = @{ name = $model['model']; version = $model['version']; skus = @(@{ name = $sku }) } }
        })
        @(Get-GovernMissingModel -Catalog $script:Catalog -AvailableModels $offered) | Should -Be @('gpt-5-mini 2025-08-07')
    }
}

Describe 'Spoke placement' {
    It 'spreads participants over the spoke accounts by object ID, with one array per account' {
        $people = @(1..30 | ForEach-Object { Get-GovernParticipant -ObjectId ('00000000-0000-0000-0000-{0:D12}' -f $_) -UserName "user$_" })
        $count = Get-GovernSpokeAccountCount $people.Count
        $count | Should -Be 3
        $buckets = Get-GovernSpokeBucket -Participants $people -AccountCount $count
        $buckets.Count | Should -Be 3
        ($buckets | ForEach-Object { $_.Count } | Measure-Object -Sum).Sum | Should -Be 30
        $single = Get-GovernSpokeBucket -Participants @($people[0]) -AccountCount 1
        $single.Count | Should -Be 1
        @($single[0]).Count | Should -Be 1
        $single[0][0].projects.hr | Should -BeExactly 'hr-user1'
    }
}

Describe 'Deployment parameter file' {
    It 'writes the parameters to a new file that only the current user can read' {
        $path = Write-GovernParameterFile -Parameters @{
            hrToolsGatewayKey = 'not-a-real-key'
            buckets = [object[]]@(, [object[]]@([ordered]@{ objectId = 'x' }))
            readerObjectIds = [object[]]@()
        }
        try {
            $document = Get-Content -LiteralPath $path -Raw | ConvertFrom-Json -AsHashtable
            $document['parameters']['hrToolsGatewayKey']['value'] | Should -BeExactly 'not-a-real-key'
            $document['parameters']['buckets']['value'][0][0]['objectId'] | Should -BeExactly 'x'
            @($document['parameters']['readerObjectIds']['value']).Count | Should -Be 0
            if (-not $IsWindows) { (Get-Item -LiteralPath $path).UnixFileMode | Should -Be ([IO.UnixFileMode]'UserRead, UserWrite') }
        } finally {
            Remove-Item -LiteralPath $path -Force
        }
    }
}
