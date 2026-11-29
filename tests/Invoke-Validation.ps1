#Requires -Version 7.4
<#
.SYNOPSIS
Runs the offline checks: PSScriptAnalyzer, then the Pester tests, which also build and lint every Bicep template.

.DESCRIPTION
Needs PowerShell 7.4 or later and the Azure CLI with Bicep (az bicep install). GitHub Actions and GitLab CI run it
the same way. It installs Pester and PSScriptAnalyzer for the current user when they're missing.
#>
[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$root = Split-Path -Parent $PSScriptRoot

$required = [ordered]@{ Pester = '5.5.0'; PSScriptAnalyzer = '1.22.0' }
foreach ($name in $required.Keys) {
    if (-not (Get-Module -ListAvailable -Name $name | Where-Object { $_.Version -ge [version]$required[$name] })) {
        Install-Module -Name $name -MinimumVersion $required[$name] -Scope CurrentUser -Force -SkipPublisherCheck
    }
    Import-Module -Name $name -MinimumVersion $required[$name]
}

$issues = @(Invoke-ScriptAnalyzer -Path $root -Recurse -Severity Warning, Error)
if ($issues.Count -gt 0) {
    ($issues | Format-Table -AutoSize RuleName, Severity, ScriptName, Line, Message | Out-String -Width 300) |
        Write-Information -InformationAction Continue
    throw "PSScriptAnalyzer reported $($issues.Count) issue(s)."
}
Write-Information -MessageData 'PSScriptAnalyzer: no issues.' -InformationAction Continue

$configuration = New-PesterConfiguration
$configuration.Run.Path = Join-Path $root 'tests'
$configuration.Run.PassThru = $true
$configuration.Output.Verbosity = 'Detailed'
$result = Invoke-Pester -Configuration $configuration
if ($result.Result -ne 'Passed') { throw "Pester: $($result.FailedCount) test(s) failed." }
