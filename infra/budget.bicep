// A monthly Cost Management budget on one demo resource group, deployed by deploy.ps1. It tracks the actual bill;
// the AI Gateway's cost limits and Monitoring page work from estimates based on public model prices.
targetScope = 'resourceGroup'

@description('Budget name, unique in the resource group.')
param budgetName string

@description('Monthly amount in the billing currency of the subscription.')
@minValue(1)
param amount int

@description('First day of the month the budget starts, as yyyy-MM-dd. deploy.ps1 keeps the start date of an existing budget.')
param startDate string

@description('Email addresses for alerts at 50, 80 and 100 percent of actual cost and 100 percent of forecast cost. Without any, the budget has no alerts.')
param alertEmails array = []

var thresholds = [
  {
    key: 'Actual_GreaterThanOrEqualTo_50_Percent'
    threshold: 50
    thresholdType: 'Actual'
  }
  {
    key: 'Actual_GreaterThanOrEqualTo_80_Percent'
    threshold: 80
    thresholdType: 'Actual'
  }
  {
    key: 'Actual_GreaterThanOrEqualTo_100_Percent'
    threshold: 100
    thresholdType: 'Actual'
  }
  {
    key: 'Forecasted_GreaterThanOrEqualTo_100_Percent'
    threshold: 100
    thresholdType: 'Forecasted'
  }
]
var notifications = toObject(thresholds, item => item.key, item => {
  enabled: true
  operator: 'GreaterThanOrEqualTo'
  threshold: item.threshold
  thresholdType: item.thresholdType
  contactEmails: alertEmails
  contactRoles: [
    'Owner'
  ]
})

resource budget 'Microsoft.Consumption/budgets@2024-08-01' = {
  name: budgetName
  properties: {
    category: 'Cost'
    amount: amount
    timeGrain: 'Monthly'
    timePeriod: {
      startDate: startDate
    }
    notifications: empty(alertEmails) ? {} : notifications
  }
}
