// Govern it demo: the team spokes, deployed by deploy.ps1 after the hub. Each spoke Foundry account hosts the
// Contoso HR and Contoso Engineering projects of up to twelve or so participants. Accounts deploy in parallel; the
// projects inside one account deploy one at a time.
targetScope = 'resourceGroup'

@description('Spoke region: the hub region.')
@allowed([
  'swedencentral'
  'francecentral'
  'northeurope'
  'westeurope'
])
param location string

@description('Resource group of the governance hub.')
param hubResourceGroupName string

param gatewayName string
param gatewayId string
param gatewayUrl string
param gatewayLocation string

@description('Spoke Foundry account names. Bucket i of buckets lands in accountNames[i].')
param accountNames array

@description('Participants per account: arrays of { objectId, userName, projects: { <team>: <project name> } }.')
param buckets array

@description('Keep Foundry instant access, including the default Auto model, on the spoke accounts.')
param enableInstantAccess bool = false

@description('MCP servers on the gateway. Each project connects to the servers of its team among these.')
param enabledToolServers array

@description('Tags for every spoke resource.')
param tags object = {}

module accounts 'spoke-account.bicep' = [for (accountName, i) in accountNames: {
  name: 'govern-spoke-account-${i}'
  params: {
    location: location
    accountName: accountName
    participants: buckets[i]
    hubResourceGroupName: hubResourceGroupName
    gatewayName: gatewayName
    gatewayId: gatewayId
    gatewayUrl: gatewayUrl
    gatewayLocation: gatewayLocation
    enableInstantAccess: enableInstantAccess
    enabledToolServers: enabledToolServers
    tags: tags
  }
}]

@description('The team projects of each spoke account, with the principal ID of each project\'s managed identity, for the chargeback query.')
output projects array = [for i in range(0, length(accountNames)): accounts[i].outputs.projects]
