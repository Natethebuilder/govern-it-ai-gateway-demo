// One spoke Foundry account with no model deployments, and the team projects of its participants.
targetScope = 'resourceGroup'

param location string
param accountName string
param participants array
param hubResourceGroupName string
param gatewayName string
param gatewayId string
param gatewayUrl string
param gatewayLocation string
param enableInstantAccess bool
param enabledToolServers array
param tags object

var catalog = loadJsonContent('catalog.json')
var readerRoleId = subscriptionResourceId('Microsoft.Authorization/roleDefinitions', 'acdd72a7-3385-48ef-bd42-f606fba81ae7')
var projects = flatten(map(participants, participant => map(catalog.teams, team => {
  objectId: participant.objectId
  userName: participant.userName
  teamId: team.id
  name: participant.projects[team.id]
})))
// Documented for API 2026-01-15-preview: an empty allow list turns instant access off for the account, including
// Auto (model router without a deployment). Neither is pinned to the EU Data Zone.
var instantSettings = enableInstantAccess ? {} : {
  instant: {
    raiPolicyName: 'Microsoft.DefaultV2'
    modelAllowList: []
  }
}

// The platform team runs the account; the team projects carry their own team and cost-centre tags.
resource account 'Microsoft.CognitiveServices/accounts@2026-01-15-preview' = {
  name: accountName
  location: location
  tags: union(tags, {
    team: 'platform'
    'cost-center': catalog.platform.costCenter
  })
  kind: 'AIServices'
  sku: {
    name: 'S0'
  }
  identity: {
    type: 'SystemAssigned'
  }
  properties: union({
    allowProjectManagement: true
    customSubDomainName: accountName
    disableLocalAuth: true
    publicNetworkAccess: 'Enabled'
  }, instantSettings)
}

// Microsoft's documented developer mapping: Reader on the Foundry resource, Foundry User on the project.
// Reader shows the account's project list, never another project's agents or data.
resource participantReaders 'Microsoft.Authorization/roleAssignments@2022-04-01' = [for participant in participants: {
  name: guid(account.id, participant.objectId, readerRoleId)
  scope: account
  properties: {
    roleDefinitionId: readerRoleId
    principalId: participant.objectId
    principalType: 'User'
  }
}]

// Concurrent child operations on one account can conflict, so its projects deploy one at a time.
@batchSize(1)
module teamProjects 'spoke-project.bicep' = [for project in projects: {
  name: 'govern-${project.name}'
  params: {
    location: location
    accountName: account.name
    projectName: project.name
    teamId: project.teamId
    participantObjectId: project.objectId
    userName: project.userName
    hubResourceGroupName: hubResourceGroupName
    gatewayName: gatewayName
    gatewayId: gatewayId
    gatewayUrl: gatewayUrl
    gatewayLocation: gatewayLocation
    enabledToolServers: enabledToolServers
    tags: tags
  }
}]

output projects array = [for (project, i) in projects: {
  name: project.name
  team: project.teamId
  principalId: teamProjects[i].outputs.projectPrincipalId
}]
