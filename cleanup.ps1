#Requires -Version 7.4
<#
.SYNOPSIS
Deletes a Govern it demo environment, so nothing keeps running or billing.

.DESCRIPTION
Shows what it will delete and asks for confirmation. Then it force-deletes the Log Analytics workspace (so it isn't
kept as soft-deleted), deletes the spokes and hub resource groups, and purges the soft-deleted Foundry accounts so
their names can be reused. Use -WhatIf to see what it would delete, or -Confirm:$false to skip the prompt.

.EXAMPLE
./cleanup.ps1

.EXAMPLE
./cleanup.ps1 -Suffix rehearsal -Confirm:$false
#>
[CmdletBinding(SupportsShouldProcess, ConfirmImpact = 'High')]
param(
    # Subscription of the demo. Default: the current az account.
    [string]$SubscriptionId,

    # The -Suffix the environment was deployed with, if any.
    [ValidatePattern('^$|^[a-z0-9]{1,10}$')]
    [string]$Suffix = ''
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
. (Join-Path $PSScriptRoot 'scripts/govern-common.ps1')

$account = Get-GovernAzAccount
if (-not $SubscriptionId) { $SubscriptionId = $account['id'] }
$names = Get-GovernEnvironment -SubscriptionId $SubscriptionId -Suffix $Suffix
$accountPattern = "^govern-(hub|spoke-\d{2})-$($names.HashSuffix)$"

$groups = @($names.SpokesResourceGroupName, $names.HubResourceGroupName | Where-Object {
    $null -ne (Get-GovernResourceGroup -SubscriptionId $SubscriptionId -Name $_)
})
$accounts = @(foreach ($group in $groups) {
    Invoke-GovernAz -Arguments @('cognitiveservices', 'account', 'list', '--resource-group', $group, '--subscription', $SubscriptionId, '--output', 'json') |
        Where-Object { "$($_['name'])" -match $accountPattern } | ForEach-Object { "$($_['name'])" }
})
$softDeleted = @(Invoke-GovernAz -Arguments @('cognitiveservices', 'account', 'list-deleted', '--subscription', $SubscriptionId, '--output', 'json') |
    Where-Object { "$($_['name'])" -match $accountPattern } | ForEach-Object { "$($_['name'])" })
$toPurge = @($accounts + $softDeleted | Select-Object -Unique)
if ($groups.Count -eq 0 -and $toPurge.Count -eq 0) {
    Write-GovernInfo "Nothing to clean up: no Govern it demo$(if ($Suffix) { " with suffix $Suffix" }) in subscription $SubscriptionId."
    return
}

$plan = @(
    if ($groups.Count -gt 0) { "resource groups $($groups -join ' and ') with everything in them" }
    if ($toPurge.Count -gt 0) { "Foundry accounts $($toPurge -join ', '), purged so they can't be recovered" }
) -join '; '
if (-not $PSCmdlet.ShouldProcess("$plan (subscription $SubscriptionId)", 'Permanently delete')) { return }

if ($names.HubResourceGroupName -in $groups) {
    $workspace = Invoke-GovernAz -Arguments @('monitor', 'log-analytics', 'workspace', 'show', '--resource-group', $names.HubResourceGroupName,
        '--workspace-name', $names.LogAnalyticsName, '--subscription', $SubscriptionId, '--output', 'json') -AllowNotFound
    if ($null -ne $workspace) {
        Write-GovernInfo "Force-deleting the Log Analytics workspace $($names.LogAnalyticsName), so it isn't kept as soft-deleted..."
        $null = Invoke-GovernAz -Arguments @('monitor', 'log-analytics', 'workspace', 'delete', '--resource-group', $names.HubResourceGroupName,
            '--workspace-name', $names.LogAnalyticsName, '--force', 'true', '--yes', '--subscription', $SubscriptionId)
    }
}
foreach ($group in $groups) {
    Write-GovernInfo "Deleting the resource group $group (several minutes)..."
    $null = Invoke-GovernAz -Arguments @('group', 'delete', '--name', $group, '--yes', '--subscription', $SubscriptionId)
}

# Deleted Foundry accounts stay soft-deleted, holding their names, until they're purged.
$remaining = $toPurge
$deadline = [DateTime]::UtcNow.AddMinutes(10)
while ($remaining.Count -gt 0) {
    $purged = Invoke-GovernAccountPurge -SubscriptionId $SubscriptionId -AccountNames $remaining
    $remaining = @($remaining | Where-Object { $_ -notin $purged })
    if ($remaining.Count -eq 0 -or [DateTime]::UtcNow -ge $deadline) { break }
    Write-GovernInfo "Waiting for $($remaining -join ', ') to show as soft-deleted..."
    Start-Sleep -Seconds 20
}
if ($remaining.Count -gt 0) {
    Write-Warning "Not purged yet: $($remaining -join ', '). Rerun cleanup.ps1$(if ($Suffix) { " -Suffix $Suffix" }) in a few minutes."
}
Write-GovernInfo 'Cleanup complete.'
