/*
 * Every word on the slides. Edit text here (or double-click it in the dev
 * server). Quotes from Microsoft documentation are verbatim: keep them so.
 * Sources: docs/architecture.md and docs/demo-script.md on the main branch.
 */

export const deck = {
  footer: 'Contoso · AI governance',
}

export const cover = {
  kicker: 'Architecture deep dive · Live demo',
  title: 'One governed front door for AI at Contoso',
  lede: 'Central models and tools on Azure AI Gateway, in the EU Data Zone, with nothing used for training.',
  audience: 'For Contoso security and platform engineering',
  zone: 'EU Data Zone',
  hub: 'Azure AI Gateway',
  external: 'external',
}

export const agenda = {
  section: 'Introductions',
  kicker: 'Introductions',
  title: 'Our hour together',
  lede: 'Twenty minutes of architecture, twenty of live demo, then GitLab and Microsoft 365 Copilot.',
  now: 'Now',
  items: [
    { id: 'intro', minutes: 5, start: '0:00', title: 'Introductions', text: 'What matters most to each of you' },
    { id: 'architecture', minutes: 20, start: '0:05', title: 'Architecture deep dive', text: 'Contoso’s requirements, mapped to the design' },
    { id: 'demo', minutes: 20, start: '0:25', title: 'Live demo', text: 'The design running in Azure, end to end' },
    { id: 'gitlab', minutes: 10, start: '0:45', title: 'GitLab and Microsoft 365 Copilot', text: 'Pipeline, GitLab MCP server, Work IQ' },
    { id: 'questions', minutes: 5, start: '0:55', title: 'Questions', text: 'Anything we haven’t covered' },
  ],
  end: '1:00',
}

export const lenses = {
  section: 'Introductions',
  kicker: 'Introductions',
  title: 'Two lenses on one platform',
  lede: 'What matters most to you today? I’ll weight the next twenty minutes to match.',
  roles: [
    {
      id: 'ciso',
      role: 'CISO',
      heading: 'Protect Contoso’s data',
      icon: 'shield',
      items: [
        { id: 'training', text: 'No training on Contoso data' },
        { id: 'eu', text: 'Everything in the EU Data Zone' },
        { id: 'identity', text: 'Managed identities, least privilege, no keys' },
        { id: 'pii', text: 'Personal data blocked centrally' },
        { id: 'audit', text: 'Audit and monitoring' },
        { id: 'hardening', text: 'Production hardening' },
      ],
    },
    {
      id: 'platform',
      role: 'Head of Platform Engineering',
      heading: 'Run AI as a platform',
      icon: 'layers',
      items: [
        { id: 'hub', text: 'Hub and spoke on Azure AI Gateway' },
        { id: 'code', text: 'Everything as code, from one catalog file' },
        { id: 'pipeline', text: 'A GitLab pipeline with workload identity federation' },
        { id: 'onboarding', text: 'Onboarding a team in one change' },
        { id: 'operations', text: 'Policies, quota and telemetry' },
        { id: 'spend', text: 'Spend limits and chargeback per team' },
      ],
    },
  ],
}

export const requirements = {
  section: 'Architecture',
  kicker: 'Architecture',
  title: 'Five requirements, mapped to the design',
  head: { requirement: 'Requirement', design: 'How the design meets it', today: 'Today' },
  live: 'Live',
  talk: 'Talk track',
  items: [
    {
      id: 'training',
      title: 'No training on Contoso data',
      design: 'Models are stateless, and prompts and completions aren’t used to train, retrain or improve them. Gateway telemetry carries no payloads.',
      live: false,
      today: 'In Microsoft’s own words',
    },
    {
      id: 'eu',
      title: 'Everything in the EU Data Zone',
      design: 'One EU region, DataZoneStandard deployments, instant access off, and the one external tool server behind a switch.',
      live: true,
      today: 'Region, deployment type, blocking the external tool server',
    },
    {
      id: 'spend',
      title: 'Control and spend tracking',
      design: 'Token and cost limits per team project, Monitoring by caller and model, chargeback per team, a budget and tags.',
      live: true,
      today: 'Budget 403, Monitoring, Cost Management',
    },
    {
      id: 'gitlab',
      title: 'GitLab',
      design: 'A pipeline that validates and deploys with workload identity federation, and GitLab’s MCP server behind the gateway, read-only.',
      live: true,
      today: 'Pipeline and MCP server',
    },
    {
      id: 'm365',
      title: 'Microsoft 365 Copilot',
      design: 'Work IQ grounds agents in Microsoft 365, and Foundry agents publish to Microsoft 365 Copilot and Teams.',
      live: false,
      today: 'Why Foundry agents, and what to set up',
    },
  ],
}

export const layers = {
  section: 'Architecture',
  kicker: 'Architecture',
  title: 'Four layers, from the AI Citadel blueprint',
  lede: 'The reference pattern from Azure AI Landing Zones, applied to Contoso.',
  production: 'In production',
  items: [
    {
      id: 'hub',
      n: '01',
      name: 'Governance hub',
      owner: 'Contoso platform team',
      parts: ['Azure AI Gateway: aliases, MCP servers, policies, access', 'Central Foundry: DataZoneStandard models, guardrail, PII blocklist'],
    },
    {
      id: 'operations',
      n: '02',
      name: 'Agent operations',
      owner: 'Contoso teams',
      parts: ['Contoso HR projects', 'Contoso Engineering projects', 'Agents, no model deployments'],
    },
    {
      id: 'management',
      n: '03',
      name: 'Agent management',
      owner: 'Every team project',
      parts: ['A managed identity per project', 'Authorized per alias and per MCP server'],
    },
    {
      id: 'foundation',
      n: '04',
      name: 'Security foundation',
      owner: 'Underneath everything',
      parts: ['Microsoft Entra ID', 'Azure RBAC', 'Central guardrail', 'Azure Monitor'],
      production: ['Azure Policy', 'Defender for Cloud', 'Purview'],
    },
  ],
  trace: {
    title: 'One request, every layer',
    steps: [
      { id: 'call', layer: '02', text: 'An agent in a Contoso HR project calls hr-chat' },
      { id: 'identity', layer: '03', text: 'It signs in as its project’s managed identity' },
      { id: 'authorize', layer: '01', text: 'The gateway checks the role on hr-chat, then the limits' },
      { id: 'answer', layer: '01', text: 'A central model answers, behind the guardrail' },
    ],
    foundation: 'Entra ID and Azure RBAC check every hop',
  },
}

export const hubSpoke = {
  section: 'Architecture',
  kicker: 'Architecture',
  title: 'Hub and spoke on Azure AI Gateway',
  lede: 'Teams never call a model or a tool directly. Their projects call aliases and MCP servers on the gateway, which forwards with its own credentials.',
  spokes: 'Spokes · a project per team',
  hub: 'Hub · Contoso platform team',
  backends: 'Backends',
  hr: { name: 'Contoso HR project', aliases: ['general-chat', 'hr-chat', 'budget-chat'], tools: ['hr-tools', 'learn'] },
  eng: { name: 'Contoso Engineering project', aliases: ['general-chat', 'eng-chat', 'budget-chat'], tools: ['learn', 'gitlab'] },
  calls: 'Calls',
  toolsLabel: 'Tools',
  note: 'No model deployments. No keys.',
  gateway: {
    name: 'Azure AI Gateway',
    aliasesLabel: 'Aliases',
    aliases: ['general-chat', 'hr-chat', 'eng-chat', 'budget-chat', 'premium-chat'],
    toolsLabel: 'MCP servers',
    tools: ['hr-tools', 'learn', 'gitlab'],
    policiesLabel: 'Policies',
    policies: 'Token limits, cost limits, rate limits',
    accessLabel: 'Access',
    access: 'Models User per alias, Tools User per MCP server',
    monitoringLabel: 'Monitoring',
    monitoring: 'Requests, tokens and estimated cost by caller',
    telemetryLabel: 'Telemetry',
    telemetry: 'OpenTelemetry export, payload capture off',
  },
  foundry: { name: 'Central Foundry', models: 'gpt-5-mini · gpt-5.1 · gpt-5.4', type: 'DataZoneStandard', guardrailLabel: 'Guardrail', guardrail: 'govern-central-guardrail' },
  hrtools: { name: 'hr-tools', detail: 'Synthetic HR MCP server' },
  telemetry: { name: 'Application Insights', detail: 'Metrics, logs, traces. No payloads.' },
  wires: { identity: 'project identity', managed: 'managed identity', key: 'backend key', telemetry: 'telemetry' },
  quote: '“Configuring one relationship doesn’t grant the other permissions.”',
  source: 'Azure AI Gateway concepts',
}

export const aliases = {
  section: 'For platform engineering',
  kicker: 'For platform engineering',
  title: 'Teams call stable aliases',
  lede: 'The platform team decides which model sits behind each alias, who may call it, and the limit per project.',
  head: { alias: 'Alias', model: 'Model', who: 'Who may call it', limit: 'Limit per project' },
  items: [
    { id: 'general', alias: 'general-chat', model: 'gpt-5-mini', who: 'Every team', limit: '20,000 tokens a minute', spend: 'USD 1 a day' },
    { id: 'hr', alias: 'hr-chat', model: 'gpt-5-mini', who: 'Contoso HR', limit: '40,000 tokens a minute' },
    { id: 'eng', alias: 'eng-chat', model: 'gpt-5.1', who: 'Contoso Engineering', limit: '40,000 tokens a minute' },
    { id: 'budget', alias: 'budget-chat', model: 'gpt-5-mini', who: 'Every team', spend: 'USD 0.01 an hour' },
    { id: 'premium', alias: 'premium-chat', model: 'gpt-5.4', who: 'Nobody: restricted', limit: '5,000 tokens a minute', restricted: true },
  ],
  estimate: 'USD limits are the gateway’s estimates from public prices.',
  swap: {
    title: 'Upgrade without touching agents',
    agent: 'hr-helper',
    agentDetail: 'HR agent',
    alias: 'hr-chat',
    from: 'gpt-5-mini',
    to: 'newer version',
    caption: 'The platform team moves the alias. The agent keeps calling hr-chat.',
  },
  catalog: {
    file: 'infra/catalog.json',
    text: 'One file drives it all: models, aliases and limits, teams, MCP servers and cost centres. The pipeline deploys it, and reruns converge.',
  },
}

export const training = {
  section: 'For the CISO',
  kicker: 'For the CISO · data protection',
  title: 'Contoso’s data doesn’t train the models',
  quoteIntro: 'Your prompts (inputs) and completions (outputs), your embeddings, and your training data:',
  quote: [
    { id: 'customers', text: 'are NOT available to other customers.' },
    { id: 'providers', text: 'are NOT available to OpenAI or other providers of Models sold by Azure.' },
    { id: 'improve', text: 'are NOT used by providers of Models sold by Azure to improve their models or services.' },
    { id: 'train', text: 'are NOT used to train any generative AI foundation models without your permission or instruction.' },
    { id: 'products', text: 'Customer Data, Prompts, and Completions are NOT used to improve Microsoft or third-party products or services without your explicit permission or instruction.' },
  ],
  source: 'Microsoft Learn · Data, privacy, and security for Models sold by Azure in Microsoft Foundry',
  facts: [
    {
      id: 'stateless',
      title: 'Stateless models',
      text: '“The models are stateless: no prompts or completions are stored in the model.”',
    },
    {
      id: 'stored',
      title: 'Stored data stays in Contoso’s tenant',
      text: 'Agent conversations and similar features store data “in the Foundry resource in the customer’s Azure tenant, within the same geography as the resource”, encrypted at rest, and deletable at any time.',
    },
    {
      id: 'telemetry',
      title: 'Telemetry without payloads',
      text: 'The gateway exports metrics, logs and traces with the caller’s identity. Payload capture is off: no prompts, completions or tool payloads.',
    },
  ],
}

export const abuse = {
  section: 'For the CISO',
  kicker: 'For the CISO · abuse monitoring',
  title: 'Abuse monitoring: automated first',
  lede: 'People review content only when automated review isn’t confident enough or isn’t available. For EEA deployments, those people are in the EEA.',
  stages: [
    { id: 'classify', n: '01', title: 'Classifiers', text: 'Check prompts and completions for harmful content.' },
    { id: 'patterns', n: '02', title: 'Abuse monitoring', text: 'Looks for patterns of use that suggest a Code of Conduct violation.' },
    { id: 'automated', n: '03', title: 'Automated review', text: 'The default for flagged prompts and completions, which it doesn’t store.' },
    { id: 'human', n: '04', title: 'Human review, if needed', text: 'Authorized Microsoft employees, Secure Access Workstations, just-in-time approval.', badge: 'In the EEA' },
  ],
  data: {
    title: 'What it means for Contoso’s data',
    items: [
      { id: 'shared', text: 'Not available to other customers or to OpenAI, and not used for training.' },
      { id: 'tenant', text: 'Agent conversations stay in Contoso’s own Foundry resource and geography.' },
      { id: 'store', text: 'The abuse monitoring data store is in Contoso’s geography too.' },
    ],
  },
  modified: {
    title: 'Modified abuse monitoring',
    text: 'For highly sensitive data, customers who meet additional Limited Access eligibility criteria can apply. Once approved, the data storage and human review aren’t performed; automated review may still run.',
  },
  notice: {
    title: 'Change notice',
    quote: '“For models made available on or after November 1, 2026, Modified Abuse Monitoring will no longer be available, beginning on a future date to be announced.”',
    text: 'At least 30 days’ notice per model. Apply early, and plan model upgrades with this in mind.',
  },
}

export const eu = {
  section: 'For the CISO',
  kicker: 'For the CISO · data residency',
  title: 'Everything in the EU Data Zone',
  lede: 'Every resource in one EU region, and one external tool server that the gateway can block centrally.',
  zone: 'EU Data Zone · one EU region, Sweden Central by default',
  outside: 'Outside the EU Data Zone · optional',
  user: { name: 'Contoso user', detail: 'Foundry portal' },
  agent: { name: 'Agent', detail: 'in a team project' },
  gateway: { name: 'Azure AI Gateway', detail: 'in the region' },
  models: { name: 'DataZoneStandard deployments', detail: 'Processed in EU member nations' },
  hrtools: { name: 'hr-tools MCP server', detail: 'Container Apps' },
  telemetry: { name: 'Application Insights', detail: 'and Log Analytics' },
  learn: { name: 'Microsoft Learn MCP', detail: 'learn.microsoft.com · on by default' },
  block: 'One change blocks it for every team',
  gitlabSelf: { name: 'Contoso GitLab MCP', detail: 'Self-Managed · in the EU' },
  gitlab: { name: 'GitLab.com MCP', detail: 'Today’s demo · hosted in the US' },
  workiq: { name: 'Work IQ', detail: 'Not deployed' },
  regionsLabel: 'Regions allowed',
  regions: 'swedencentral · francecentral · northeurope · westeurope',
  instantLabel: 'Instant access off',
  instant: 'Auto can route globally',
  openItem: 'To confirm with Microsoft: where AI Gateway processes request data.',
}

export const identity = {
  section: 'Identity and access',
  kicker: 'Identity and access',
  title: 'Teams hold no keys. Each project calls as its own identity.',
  lede: 'Each team project calls the gateway as its managed identity, with a role on single aliases and MCP servers. Seeing a model isn’t permission to call it.',
  aliasesLabel: 'Aliases · AI Gateway Models User',
  toolsLabel: 'MCP servers · AI Gateway Tools User',
  columns: ['general-chat', 'hr-chat', 'eng-chat', 'budget-chat', 'premium-chat', 'hr-tools', 'learn', 'gitlab'],
  rows: [
    { id: 'hr', name: 'Contoso HR project', detail: 'managed identity', cells: ['ok', 'ok', 'none', 'ok', 'deny', 'ok', 'ok', 'none'] },
    { id: 'eng', name: 'Contoso Engineering project', detail: 'managed identity', cells: ['ok', 'deny', 'ok', 'ok', 'deny', 'none', 'ok', 'ok'] },
  ],
  legend: { ok: 'Role assigned', deny: 'In the connection, no role: 403', none: 'Not in the connection' },
  optional: 'optional',
  keys: 'Key-based authentication is off on Foundry, Log Analytics and Application Insights.',
  cards: [
    { id: 'people', title: 'People', text: 'Reader on the hub and on their spoke account. Foundry User on their own projects, nothing more.' },
    { id: 'gateway', title: 'The gateway', text: 'Its own managed identity: Foundry User on the central account only, plus publishing its telemetry.' },
    { id: 'platform', title: 'The platform team', text: 'Owner, or Contributor plus Role Based Access Control Administrator. The pipeline signs in without a secret.' },
  ],
}

export const team = {
  section: 'Identity and access',
  kicker: 'Identity and access · a team member’s view',
  title: 'People get a project. The project gets the gateway.',
  lede: 'A team member builds agents in their team’s project. The project’s identity, not the person, holds the team’s access to models and tools.',
  flow: {
    person: { name: 'HR team member', detail: 'in the team’s Entra group' },
    project: { name: 'Contoso HR project', detail: 'managed identity' },
    gateway: { name: 'Azure AI Gateway', detail: 'HR’s aliases and MCP servers' },
    personRole: 'Foundry User',
    projectRole: 'Models User · Tools User',
    noRole: 'No gateway role, no key',
  },
  people: [
    {
      id: 'hr',
      title: 'HR team member',
      rows: [
        { id: 'opens', label: 'Opens', text: 'The HR project in the Foundry portal' },
        { id: 'can', label: 'Can', text: 'Build, test and run agents on HR’s models, hr-tools and Microsoft Learn' },
        { id: 'cant', label: 'Can’t', text: 'Deploy a model, add a connection, see a key, or open another project’s agents' },
      ],
    },
    {
      id: 'eng',
      title: 'Engineering team member',
      rows: [
        { id: 'opens', label: 'Opens', text: 'The Engineering project' },
        { id: 'can', label: 'Can', text: 'The same, with Engineering’s models, Microsoft Learn and GitLab read-only' },
        { id: 'cant', label: 'Can’t', text: 'The same, and write to GitLab until the platform team unblocks add_branch' },
      ],
    },
    {
      id: 'platform',
      title: 'Platform team',
      rows: [
        { id: 'opens', label: 'Opens', text: 'The AI Gateway portal and the catalog in GitLab' },
        { id: 'can', label: 'Can', text: 'Change aliases, limits, tools and access for every team' },
        { id: 'cant', label: 'Can’t', text: 'Change the hub outside the pipeline, in production' },
      ],
    },
  ],
  consumerLabel: 'Agent users',
  consumer: 'Foundry Agent Consumer: they use agents and build nothing.',
  aroundLabel: 'Around the gateway?',
  around: 'Models: no. Direct calls to public MCP servers: closed in production by the approved-tools policy (preview) and outbound network isolation.',
}

export const spend = {
  section: 'Control and spend',
  kicker: 'Control and spend',
  title: 'Spend, governed and observed in four places',
  lede: 'Hard limits on the gateway, estimates in Monitoring, chargeback per team, and the actual bill in Cost Management.',
  steps: [
    { id: 'limit', n: '01', verb: 'Limit', title: 'Gateway policies', text: 'Token and cost limits per project identity, on each alias.' },
    { id: 'observe', n: '02', verb: 'Observe', title: 'AI Gateway Monitoring', text: 'Requests, tokens and estimated cost by model and caller, and every limited or blocked call.' },
    { id: 'attribute', n: '03', verb: 'Attribute', title: 'Chargeback per team', text: 'Gateway telemetry in Log Analytics. One query splits calls and tokens by team, project, cost centre and alias.' },
    { id: 'bill', n: '04', verb: 'Bill', title: 'Cost Management', text: 'A monthly budget with alerts at 50, 80 and 100% of actual cost and 100% of forecast, plus team and cost-centre tags.' },
  ],
  limitTags: { tokens: '429 · token limit', cost: '403 · LlmCostQuotaExceeded' },
  callers: ['HR', 'ENG'],
  centres: [
    { id: 'hr', label: 'Contoso HR', code: 'CC-2100' },
    { id: 'eng', label: 'Contoso Engineering', code: 'CC-3100' },
  ],
  thresholds: ['50%', '80%', '100%'],
  quote: '“Estimated model-spend controls help govern usage; provider billing remains the source for actual charges.”',
  source: 'Azure AI Gateway concepts',
}

export const hardening = {
  section: 'Production',
  kicker: 'Production',
  title: 'From this demo to production',
  items: [
    { id: 'policy', title: 'Azure Policy', text: 'Allowed locations: EU regions only. DataZone deployments and approved models only, agents limited to the gateway’s tools, and instant access off.' },
    { id: 'network', title: 'Private networking', text: 'Private endpoints with public access off, gateway connectivity to private backends, and virtual network integration for Foundry Agent Service.' },
    { id: 'defender', title: 'Defender for Cloud and Purview', text: 'Threat protection for the AI services, and data classification, audit and compliance for AI interactions.' },
    { id: 'keys', title: 'Keys and images', text: 'Customer-managed keys for data that Foundry stores, and container images from a private registry in the EU.' },
    { id: 'identity', title: 'Identity', text: 'Per-user OAuth for GitLab, Conditional Access for hub administrators, and Privileged Identity Management for platform roles.' },
    { id: 'operations', title: 'Operations', text: 'A spoke account per team, separate development and production hubs, changes only through the pipeline, and logs in Contoso’s central workspace and SIEM.' },
  ],
  gaLabel: 'Generally available',
  ga: [
    { id: 'gateway', text: 'Azure AI Gateway' },
    { id: 'models', text: 'Foundry Models: DataZoneStandard, guardrails, blocklists' },
    { id: 'gitlab', text: 'GitLab MCP server' },
    { id: 'workiq', text: 'Work IQ MCP endpoint' },
  ],
  previewLabel: 'Preview or rolling out',
  preview: [
    { id: 'instant', text: 'Foundry instant access' },
    { id: 'connected', text: 'Connected models in Foundry' },
    { id: 'audit', text: 'GitLab AI audit events: beta' },
    { id: 'tools', text: 'Approved-tools policy' },
    { id: 'vnet', text: 'Gateway VNet integration' },
  ],
}

export const slz = {
  section: 'Production',
  kicker: 'Production · Sovereign Landing Zone',
  title: 'It lands inside your Sovereign Landing Zone, not beside it.',
  lede: 'The AI hub is a platform-team service in a Corp landing zone, and each team’s spoke has its own. Your residency and encryption levels apply as they are.',
  treeLabel: 'Management groups and subscriptions',
  tree: [
    { id: 'contoso', kind: 'group', depth: 0, name: 'Contoso' },
    { id: 'platform', kind: 'group', depth: 1, name: 'Platform' },
    { id: 'connectivity', kind: 'sub', depth: 2, name: 'Connectivity', detail: 'network hub: firewall, private DNS, ExpressRoute' },
    { id: 'management', kind: 'sub', depth: 2, name: 'Management · Security', detail: 'central logs, Sentinel, Managed HSM' },
    { id: 'corp', kind: 'group', depth: 1, name: 'Landing zones · Corp' },
    { id: 'aihub', kind: 'hub', depth: 2, name: 'AI hub', detail: 'gateway and central models' },
    { id: 'hr', kind: 'sub', depth: 2, name: 'HR spoke', detail: 'its own landing zone' },
    { id: 'eng', kind: 'sub', depth: 2, name: 'Engineering spoke', detail: 'its own landing zone' },
    { id: 'sandbox', kind: 'group', depth: 1, name: 'Sandbox' },
    { id: 'pilot', kind: 'sub', depth: 2, name: 'Pilot', detail: 'a demo like today’s, isolated' },
  ],
  link: 'through the network hub',
  controlsLabel: 'Sovereign Landing Zone controls',
  controls: [
    { id: 'l1', name: 'Level 1 · Data residency', status: 'Applies', tone: 'green', text: 'EU regions only. It doesn’t govern where a Global deployment processes prompts: hence DataZoneStandard and instant access off.' },
    { id: 'l2', name: 'Level 2 · Encryption at rest', status: 'Applies', tone: 'green', text: 'Customer-managed keys per Foundry account, in Managed HSM: one more reason for a spoke account per team.' },
    { id: 'l3', name: 'Level 3 · Encryption in use', status: 'Not these services', tone: 'ghost', text: 'Only confidential-computing SKUs, which these AI services aren’t. So Corp, not Confidential Corp; Secret data requires Level 3.' },
    { id: 'corp', name: 'Corp guardrails', status: 'Production change', tone: 'ghost', text: 'Public endpoints are denied for Foundry and Container Apps: production uses private endpoints and an internal hr-tools.' },
  ],
  quote: '“For production, treat isolation as the default.”',
  source: 'Microsoft Foundry rollout guidance',
}

export const demo = {
  section: 'Live demo',
  kicker: 'Live demo · 20 minutes',
  title: 'Now, live in Azure',
  lede: 'Seven moments, each one tied to a requirement.',
  items: [
    { id: 'eu', title: 'EU Data Zone proof in the portal', tag: 'Data residency' },
    { id: 'central', title: 'Central models, no deployments in the team project', tag: 'Hub and spoke' },
    { id: 'agent', title: 'An agent built on the gateway’s models and tools', tag: 'Platform' },
    { id: 'pii', title: 'Personal data blocked centrally', tag: 'Data protection' },
    { id: 'restriction', title: 'Team restriction: 403', tag: 'Identity' },
    { id: 'budget', title: 'Budget 403, Monitoring and Cost Management', tag: 'Spend' },
    { id: 'policy', title: 'A live policy change on the hub', tag: 'Control' },
  ],
  next: 'Then the GitLab pipeline and MCP server, and Microsoft 365 Copilot with Work IQ.',
}

export const closing = {
  section: 'Questions',
  title: 'Questions',
  lede: 'One governed front door for AI at Contoso.',
  items: [
    { id: 'training', text: 'No training on Contoso data' },
    { id: 'eu', text: 'Everything in the EU Data Zone' },
    { id: 'spend', text: 'Control and spend tracking' },
    { id: 'gitlab', text: 'GitLab' },
    { id: 'm365', text: 'Microsoft 365 Copilot' },
  ],
}
