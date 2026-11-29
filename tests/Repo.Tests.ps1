BeforeAll {
    $script:Root = Split-Path -Parent $PSScriptRoot
    . (Join-Path $script:Root 'scripts/govern-common.ps1')

    # Follows a relative path segment by segment and compares names case-sensitively, on every file system.
    function Test-ExactPath([string]$BasePath, [string]$RelativePath) {
        $current = $BasePath
        foreach ($segment in ($RelativePath -split '[\\/]')) {
            if ($segment -in @('', '.')) { continue }
            if ($segment -eq '..') { $current = Split-Path -Parent $current; continue }
            $entry = @(Get-ChildItem -LiteralPath $current -Force | Where-Object { $_.Name -ceq $segment })
            if ($entry.Count -eq 0) { return $false }
            $current = $entry[0].FullName
        }
        $true
    }
}

Describe 'Scripts' {
    It '<_> parses without errors' -ForEach @('deploy.ps1', 'cleanup.ps1', 'scripts/govern-common.ps1', 'tests/Invoke-Validation.ps1') {
        $tokens = $null
        $errors = $null
        $null = [Management.Automation.Language.Parser]::ParseFile((Join-Path $script:Root $_), [ref]$tokens, [ref]$errors)
        $errors | Should -BeNullOrEmpty
    }

    It 'offers only the EU regions where AI Gateway runs, defaulting to swedencentral' {
        $tokens = $null
        $errors = $null
        $ast = [Management.Automation.Language.Parser]::ParseFile((Join-Path $script:Root 'deploy.ps1'), [ref]$tokens, [ref]$errors)
        $location = @($ast.ParamBlock.Parameters | Where-Object { $_.Name.VariablePath.UserPath -eq 'Location' })[0]
        $set = @($location.Attributes | Where-Object { $_.TypeName.Name -eq 'ValidateSet' })[0]
        @($set.PositionalArguments | ForEach-Object { $_.Value }) | Should -Be $script:GovernRegions
        $location.DefaultValue.Value | Should -BeExactly 'swedencentral'
    }
}

Describe 'Documentation' {
    It 'resolves every relative link with exact case' {
        $broken = @(foreach ($file in Get-ChildItem -LiteralPath $script:Root -Recurse -File -Filter '*.md') {
            $text = Get-Content -LiteralPath $file.FullName -Raw
            foreach ($match in [regex]::Matches($text, '\]\(([^)\s]+)\)')) {
                $target = $match.Groups[1].Value
                if ($target -match '^(https?:|mailto:|#)') { continue }
                $path = ($target -split '#')[0]
                if ($path -and -not (Test-ExactPath -BasePath $file.DirectoryName -RelativePath $path)) { "$($file.Name): $target" }
            }
        })
        $broken | Should -BeNullOrEmpty
    }

    It 'states no AI credit amounts' {
        foreach ($file in Get-ChildItem -LiteralPath $script:Root -Recurse -File -Filter '*.md') {
            Get-Content -LiteralPath $file.FullName -Raw |
                Should -Not -Match '(?i)credits?[^.\n]{0,40}\$\s?\d|\$\s?\d[^.\n]{0,40}credits?' -Because $file.Name
        }
    }
}
