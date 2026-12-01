# Contoso AI governance architecture

For Contoso's CISO and Head of Platform Engineering. This document maps Contoso's requirements to the design that
the demo deploys, and says what's generally available, what's in preview and what a production rollout adds. The
[demo script](demo-script.md) walks through it live.

Quotes come from Microsoft and GitLab documentation and the GitLab handbook, read between 29 November and 1 December
2026; follow the links for the current text.

- [Contoso's requirements](#contosos-requirements)
- [Architecture](#architecture)
- [For the CISO](#for-the-ciso)
- [For the Head of Platform Engineering](#for-the-head-of-platform-engineering)
- [Spend controls](#spend-controls)
- [GitLab](#gitlab)
- [Microsoft 365 Copilot and Work IQ](#microsoft-365-copilot-and-work-iq)
- [Generally available and preview](#generally-available-and-preview)
- [Production hardening](#production-hardening)
- [In Contoso's Sovereign Landing Zone](#in-contosos-sovereign-landing-zone)
- [Open items to confirm](#open-items-to-confirm)

## Contoso's requirements

| Requirement | How the design meets it | Shown live |
|---|---|---|
| 1. No training on Contoso data | Models sold by Azure are stateless, and prompts and completions aren't used to train, retrain or improve the base models. The gateway exports telemetry without prompts, completions or tool payloads. | Talk track, with Microsoft's own wording |
| 2. Everything in the EU Data Zone | Every resource in one EU region; DataZoneStandard deployments; Foundry instant access off; the one external tool server, Microsoft Learn, behind a deploy switch | Region and deployment type in the portals; blocking the external tool server live |
| 3. Control and spend tracking | Per-project token limits and cost limits on the gateway; Monitoring by caller and model; telemetry to Application Insights with a chargeback query per team; a Cost Management budget; team and cost-centre tags | Budget 403, Monitoring, Cost Management |
| 4. GitLab | A GitLab pipeline that validates and deploys with workload identity federation; GitLab's MCP server behind the gateway, read-only | Pipeline and MCP server |
| 5. Microsoft 365 Copilot | Work IQ to ground agents in Microsoft 365, and publishing Foundry agents to Microsoft 365 Copilot and Teams | Talk track: why Foundry agents, and what Contoso needs to set up |

## Architecture

### Four layers

The design follows the AI Citadel blueprint from [Azure AI Landing Zones](https://github.com/Azure/AI-Landing-Zones):

```mermaid
flowchart TB
  subgraph L1["1. Governance hub: Contoso platform team"]
    gw["Azure AI Gateway<br/>aliases, MCP servers, policies, access"]
    central["Central Foundry<br/>DataZoneStandard models, guardrail, PII blocklist"]
  end
  subgraph L2["2. Agent operations: Contoso teams"]
    hr["Contoso HR projects"]
    eng["Contoso Engineering projects"]
  end
  subgraph L3["3. Agent management"]
    mi["Project managed identities<br/>the gateway authorizes each project"]
  end
  subgraph L4["4. Security foundation"]
    sec["Entra ID, Azure RBAC, Azure Policy, Azure Monitor<br/>production: Defender for Cloud, Purview"]
  end
  hr --> mi
  eng --> mi
  mi --> gw
  gw --> central
  sec -.-> L1
  sec -.-> L2
```

| Layer | In this design |
|---|---|
| 1. Governance hub | The AI Gateway's aliases, policies, MCP servers and access, plus the central models and guardrail |
| 2. Agent operations | Team projects in Foundry: agents, no model deployments, connections to the gateway |
| 3. Agent management | Each project's managed identity is the caller the gateway authorizes, per alias and per MCP server |
| 4. Security foundation | Entra ID, Azure RBAC, the central guardrail and Azure Monitor. In production also Azure Policy, Defender for Cloud and Purview. |

### Hub and spoke on Azure AI Gateway

```mermaid
flowchart LR
  subgraph hub["Hub: rg-govern-hub, owned by the Contoso platform team"]
    gw["Azure AI Gateway<br/>aliases, MCP servers,<br/>policies, access"]
    foundry["Central Foundry<br/>gpt-5-mini, gpt-5.1, gpt-5.4<br/>DataZoneStandard, guardrail"]
    hrtools["hr-tools<br/>synthetic MCP server"]
    appi["Application Insights<br/>and Log Analytics"]
    gw -- managed identity --> foundry
    gw -- backend key --> hrtools
    gw -. telemetry without payloads .-> appi
  end
  subgraph spokes["Spokes: rg-govern-spokes, one HR and one Engineering project per person"]
    hrp["Contoso HR project<br/>general-chat, hr-chat, budget-chat<br/>hr-tools, learn"]
    engp["Contoso Engineering project<br/>general-chat, eng-chat, budget-chat<br/>learn, gitlab"]
  end
  hrp -- project identity --> gw
  engp -- project identity --> gw
```

Teams never call a model deployment or a tool directly. Their projects call **aliases** and **MCP servers** on the
gateway, which forwards to the backends with its own credentials. Microsoft's
[AI Gateway concepts](https://learn.microsoft.com/azure/ai-gateway/concepts) describe the three relationships:
administrator to gateway, caller to gateway, and gateway to backend, and "configuring one relationship doesn't grant
the other permissions."

### Data flow and the EU Data Zone

```mermaid
flowchart LR
  user["Contoso user<br/>Foundry portal"]
  subgraph eu["EU Data Zone: every resource in one EU region, such as Sweden Central"]
    agent["Agent in a team project"]
    gw["Azure AI Gateway"]
    models["Central DataZoneStandard deployments<br/>processed in EU member nations"]
    hrtools["hr-tools MCP server"]
    telemetry["Application Insights<br/>Log Analytics"]
  end
  subgraph external["Outside the EU Data Zone, optional"]
    learn["Microsoft Learn MCP<br/>learn.microsoft.com<br/>on by default, -NoLearnMcp"]
    gitlab["Contoso GitLab MCP<br/>off by default, -GitLabHost"]
    workiq["Work IQ<br/>not deployed"]
  end
  user --> agent --> gw
  gw --> models
  gw --> hrtools
  gw -. tool calls .-> learn
  gw -. tool calls .-> gitlab
  agent -. not deployed .-> workiq
  gw -. metrics, logs, traces .-> telemetry
```

Where GitLab sits depends on how Contoso hosts it: GitLab.com, or a Self-Managed instance that may be in the EU. See
[GitLab.com or GitLab Self-Managed](#gitlabcom-or-gitlab-self-managed).

## For the CISO

### No training on Contoso data

From [Data, privacy, and security for Models sold by Azure in Microsoft Foundry](https://learn.microsoft.com/azure/foundry/responsible-ai/openai/data-privacy):

> Your prompts (inputs) and completions (outputs), your embeddings, and your training data:
>
> - are NOT available to other customers.
> - are NOT available to OpenAI or other providers of Models sold by Azure.
> - are NOT used by providers of Models sold by Azure to improve their models or services.
> - are NOT used to train any generative AI foundation models without your permission or instruction.
> - Customer Data, Prompts, and Completions are NOT used to improve Microsoft or third-party products or services
>   without your explicit permission or instruction.

> The models are stateless: no prompts or completions are stored in the model. Additionally, prompts and completions
> are not used to train, retrain, or improve the base models.

Some features do store data, such as the Responses API and agent conversations. The same page says that data stored
for these features "is stored at rest in the Foundry resource in the customer's Azure tenant, within the same
geography as the resource", is encrypted at rest with Microsoft-managed keys by default, with customer-managed keys as
an option, and "can be deleted by the customer at any time."

The gateway's telemetry exporter has payload capture off ([`telemetry.bicep`](../infra/telemetry.bicep)): Application
Insights receives metrics, logs and traces with the caller's identity claims, but no prompts, completions or tool
payloads.

### Abuse monitoring

From [Abuse monitoring](https://learn.microsoft.com/azure/foundry/openai/concepts/abuse-monitoring): classifier
models check prompts and completions for harmful content, and an abuse monitoring system looks for patterns of use
that suggest a violation of the Code of Conduct. Flagged prompts and completions are reviewed by automated means by
default, and "prompts and completions that undergo such review are not stored by the abuse monitoring system or used
to train the AI model or other systems." Human review happens only when automated review isn't confident enough or
isn't available. Human reviewers
are authorized Microsoft employees who use Secure Access Workstations with just-in-time approval, and "for Models sold
by Azure deployed in the European Economic Area, the authorized Microsoft employees are located in the European
Economic Area." For DataZone deployments, the data privacy page says the abuse monitoring data store is "stored in the
customer-designated geography."

**Modified abuse monitoring.** For highly sensitive data, "Microsoft allows customers who meet additional Limited
Access eligibility criteria to apply to modify abuse monitoring" ([application form](https://customervoice.microsoft.com/Pages/ResponsePage.aspx?id=v4j5cvGGr0GRqy180BHbR7en2Ais5pxKtso_Pz4b1_xUOE9MUTFMUlpBNk5IQlZWWkcyUEpWWEhGOCQlQCN0PWcu)).
Once approved, the data storage and human review described above aren't performed, although automated review may
still run. Microsoft also announces a change: "For models made available on or after November 1, 2026, Modified Abuse
Monitoring will no longer be available, beginning on a future date to be announced," with at least 30 days' notice
per model. Contoso should apply early and plan model upgrades with this in mind.

### EU Data Zone

From the [data privacy page](https://learn.microsoft.com/azure/foundry/responsible-ai/openai/data-privacy):

> If you create a DataZone deployment in a Foundry resource located in a European Union Member Nation, prompts and
> responses may be processed in that or any other European Union Member Nation. For both Global and DataZone
> deployment types, any data stored at rest, such as uploaded data, and including the abuse monitoring data store
> created for Global and DataZone deployments, is stored in the customer-designated geography.

| Component | Where it runs |
|---|---|
| Azure AI Gateway | The deployment region (see [open items](#open-items-to-confirm)) |
| Central Foundry account, DataZoneStandard deployments | The deployment region; inference in EU member nations |
| Team projects and their agents | The deployment region |
| `hr-tools` (Container Apps), Log Analytics, Application Insights and its managed resource group (data collection endpoint and rule, Azure Monitor workspace) | The deployment region |
| Application Insights smart detection | Global: "Failure Anomalies is a global service" ([Microsoft](https://learn.microsoft.com/azure/azure-monitor/alerts/proactive-arm-config#failure-anomalies-alert-rule)). Application Insights creates its rule automatically, and `deploy.ps1` deletes it. |
| Microsoft Learn MCP server | learn.microsoft.com, outside the EU Data Zone. On by default; `-NoLearnMcp` leaves it out, and the gateway can block it centrally in one change. |
| GitLab MCP server | Contoso's GitLab host. GitLab.com runs in the US; Self-Managed, for example on Azure in the deployment region, or Dedicated in Frankfurt or Stockholm keeps it in the EU. Off by default. |
| Work IQ | Microsoft 365. Not deployed; see [Microsoft 365 Copilot and Work IQ](#microsoft-365-copilot-and-work-iq). |

`deploy.ps1` accepts only `swedencentral`, `francecentral`, `northeurope` and `westeurope`, the EU regions where
Azure AI Gateway runs, and the templates reject any other region.

**Instant access off.** [Instant access](https://learn.microsoft.com/azure/foundry/concepts/instant-models) (preview)
lets a project call models by name without a deployment, and Auto, "model router without a deployment, works in every
model router region". Neither is pinned to the EU Data Zone; Microsoft's own guidance is that deployments "remain the
right choice when you need reserved throughput, custom content filters, data residency, or advanced enterprise
configurations." The hub and spoke accounts therefore carry the documented setting
`instant: { raiPolicyName: 'Microsoft.DefaultV2', modelAllowList: [] }`, which removes instant models and the
default Auto model from the team projects. The setting is documented for API version 2026-01-15-preview only, so
the accounts use that version. In production, administrators "can turn off instant access at the subscription level
through Azure Policy."

### Identity and RBAC

No one in a team holds a key, and no team project holds a model deployment.

| Identity | Role | Scope |
|---|---|---|
| Each person (participant) | Reader | The hub resource group |
| | Reader | The spoke Foundry account that hosts their projects |
| | Foundry User | Their own two projects only |
| Each team project's managed identity | AI Gateway Models User | Each alias of its team |
| | AI Gateway Tools User | Each MCP server of its team |
| The gateway's managed identity | Foundry User | The central Foundry account only |
| | Monitoring Metrics Publisher | The Application Insights data collection rule |
| Platform team (presenter) | Owner, or Contributor plus Role Based Access Control Administrator | The subscription |
| GitLab pipeline | The same as the platform team. Directory Readers only to resolve participants by name; `upn=objectId` participants need no directory access | The subscription |

- **Managed identities, not keys.** The Foundry accounts, Log Analytics and Application Insights have local
  (key-based) authentication turned off. Team projects call the gateway with their managed identity, and the gateway
  calls the central Foundry account with its own. The gateway also supports runtime API keys, but "runtime API keys
  grant gateway-wide access" ([AI Gateway concepts](https://learn.microsoft.com/azure/ai-gateway/concepts)), so the
  design uses Entra runtime access scoped to single aliases and MCP servers instead.
- **Least privilege.** Participants can open their projects, build agents and inspect the hub, but not change it.
  No participant gets Owner, Contributor, User Access Administrator or Role Based Access Control Administrator on any
  demo resource; the tests check this in the compiled templates.
- **Visibility isn't access.** A project's model connection lists aliases that its team can't call, such as
  `premium-chat`. The gateway refuses them with a 403, because the project's identity holds no role on them.
- **Secrets.** The key that the gateway sends to `hr-tools` is a secure deployment parameter, a write-only gateway
  header and a container app secret; Reader exposes none of them.

### What a team member gets

Access has two layers. People get a project: Foundry User on their team's project lets them build and run its
agents, and Reader on the spoke account lets the Foundry portal show the account. That's Microsoft's sample mapping
for developers, who "build agents in a project with pre-deployed Foundry models and pre-built connections"
([Foundry RBAC](https://learn.microsoft.com/azure/foundry/concepts/rbac-foundry#sample-enterprise-rbac-mappings-for-projects)).
The project gets the gateway: its managed identity holds the team's gateway roles. People hold no gateway role and no
key, so everyone in a project shares its models, tools and limits.

| | HR team member | Engineering team member | Platform team |
|---|---|---|---|
| Opens | The HR project in the Foundry portal | The Engineering project | The AI Gateway portal and the catalog in GitLab |
| Can | Build, test and run agents on HR's models, `hr-tools` and Microsoft Learn | The same, with Engineering's models, Microsoft Learn and GitLab read-only | Change aliases, limits, tools and access for every team |
| Can't | Deploy a model, add a connection, see a key, or open another project's agents | The same, and write to GitLab until the platform team unblocks `add_branch` | Change the hub outside the pipeline, in production |

People who only use agents need **Foundry Agent Consumer** on the project or the agent, which "allows interacting with
Foundry agents at runtime". In this demo, each person gets their own HR and Engineering project, plus Reader on the
hub, so that one person can try every team. In production, Contoso would grant Foundry User to each team's Entra
group, and the platform team would change the hub only through the pipeline, with Privileged Identity Management for
its roles.

#### Can a team go around the gateway?

- **Models: no.** The spoke accounts have no deployments, Foundry User can't create a deployment or a connection, and
  key-based access and instant access are off.
- **Tools: yes, until Contoso closes it.** A team member can't add a connection, but an agent can name a public MCP
  server's URL directly. In the demo environment, a Responses API call from an HR project, which needs only what
  Foundry User grants, listed Microsoft Learn's tools straight from learn.microsoft.com, including the code-sample
  search that the gateway blocks. Two controls close this in production:
  - The built-in Azure Policy **[Preview]: Microsoft Foundry agents and toolboxes should only use approved tools**,
    with the gateway's MCP endpoints as the approved endpoints. With `Deny`, it blocks creating or updating an agent
    or toolbox that uses any other
    ([Govern tools](https://learn.microsoft.com/azure/foundry/control-plane/govern-tools#assign-an-azure-policy-for-tools)).
  - Outbound network isolation for the Foundry resources, with a firewall that lets agents reach only the gateway
    ([network isolation](https://learn.microsoft.com/azure/foundry/how-to/configure-private-link)). Choose it when you
    create them: "You cannot take your existing Foundry deployment and add outbound virtual network injection."

### PII and content controls

- **Central guardrail.** Every central deployment uses `govern-central-guardrail`: the default harm filters on
  prompts and completions, jailbreak detection, protected material, and the regex blocklist `govern-pii-patterns` on
  completions (email addresses and international phone numbers). It runs in synchronous mode, so streamed output is
  checked before it's returned. A team project's own guardrails don't apply to models it reaches through a
  connection, which is why the guardrail sits on the central deployments: every team gets it without configuring
  anything.
- **Tool controls on the gateway.** `hr_update_salary` is blocked, Microsoft Learn code-sample search is blocked, and
  every GitLab write tool is blocked; the platform team can unblock `add_branch` when Engineering needs it.
  Approving a tool call in the playground doesn't override central policy.
- **Limits of a regex blocklist.** It blocks anything that looks like an email address or phone number, including
  false positives, and misses personal data in other forms. In production, combine it with Microsoft Purview data
  classification and tune it with red-teaming.

### Audit and monitoring

- **Control plane.** The Azure Activity Log records every change to the gateway, its policies, the Foundry
  resources and role assignments, by user or pipeline identity.
- **AI Gateway Monitoring.** Requests, tokens and estimated cost by model and caller; policy outcomes such as
  rate-limited, cost-limited and blocked calls; and single-call traces.
- **Application Insights.** The gateway exports OpenTelemetry metrics, logs and traces with the caller's tenant,
  object and application ID claims, without payloads. Log Analytics keeps them for 30 days.
- **GitLab.** GitLab can record an AI audit event for each MCP tool call; see [GitLab](#gitlab).
- **Production.** Send the Activity Log and diagnostics to Contoso's central workspace and Microsoft Sentinel, and
  add Defender for Cloud and Purview; see [Production hardening](#production-hardening).

## For the Head of Platform Engineering

### Hub and spoke on Azure AI Gateway

| Element | In this design |
|---|---|
| Model provider | `central-foundry`: the central Foundry account, reached with the gateway's managed identity |
| Registered models | gpt-5-mini, gpt-5.1, gpt-5.4: DataZoneStandard deployments behind the central guardrail |
| Aliases | The stable names projects call; see the table below |
| MCP servers | `hr-tools` (synthetic HR system), `learn` (Microsoft Learn, external), `gitlab` (optional) |
| Policies | Token limits and cost limits per caller identity on aliases; request rate limits on MCP servers |
| Access | AI Gateway Models User per alias and AI Gateway Tools User per MCP server, for each project identity |

| Alias | Backend | Who may call it | Policies per project |
|---|---|---|---|
| `general-chat` | gpt-5-mini | Every team | 20,000 tokens per minute and USD 1 of estimated spend per day |
| `hr-chat` | gpt-5-mini | Contoso HR | 40,000 tokens per minute |
| `eng-chat` | gpt-5.1 | Contoso Engineering | 40,000 tokens per minute |
| `budget-chat` | gpt-5-mini | Every team | USD 0.01 of estimated spend per hour, to show the limit |
| `premium-chat` | gpt-5.4 | Nobody: restricted | 5,000 tokens per minute |

Aliases decouple teams from backend models: the platform team can move an alias to a new model version without any
team changing its agents. Everything here comes from one file, [`catalog.json`](../infra/catalog.json): models,
aliases and their limits, teams with their aliases, MCP servers and cost centres, and the GitLab tool lists.

### Infrastructure as code

| File | Deploys |
|---|---|
| [`hub.bicep`](../infra/hub.bicep) | The gateway, central Foundry account, deployments, guardrail, aliases, MCP servers, `hr-tools`, monitoring |
| [`spokes.bicep`](../infra/spokes.bicep), [`spoke-account.bicep`](../infra/spoke-account.bicep), [`spoke-project.bicep`](../infra/spoke-project.bicep) | Spoke Foundry accounts and the team projects, with their connections and roles |
| [`gateway-roles.bicep`](../infra/gateway-roles.bicep) | Runtime roles for one project identity on single aliases and MCP servers |
| [`telemetry.bicep`](../infra/telemetry.bicep) | The gateway's OpenTelemetry exporter |
| [`budget.bicep`](../infra/budget.bicep) | The monthly Cost Management budget |

[`deploy.ps1`](../deploy.ps1) uses only the Azure CLI. It checks the region first, resolves participants and stops
if names would clash, deploys the hub (twice on the first run: Azure preflight rejects a guardrail that references a
blocklist that doesn't exist yet), then the spokes, telemetry and budgets. Reruns converge: participants keep their
spoke account, central capacity is never reduced, and the `hr-tools` key is reused. Secure values never appear on a
command line. [`cleanup.ps1`](../cleanup.ps1) removes an environment completely.

A deployment replaces each alias and MCP server whole, so a rerun restores the values in the catalog and templates.
Change policies in the portal for experiments; make lasting changes in code.

### Onboarding a team

- **As code (the operating model).** Add the team to [`catalog.json`](../infra/catalog.json) with its aliases,
  visible aliases, MCP servers and cost centre, add its project prefix to `$GovernTeamPrefixes` in
  [`govern-common.ps1`](../scripts/govern-common.ps1), and run the pipeline. Every participant gets a project for the
  new team, with its connections and alias-scoped roles.
- **In the portal (for a one-off).** Create a project, connect it to the gateway with managed identity
  authentication, and assign AI Gateway Models User on the aliases it may call. The
  [hands-on presenter notes](presenter-guide.md#demo-a-onboard-a-team) have the steps.

Either way, onboarding takes a project, a connection and alias-scoped roles: no model deployment and no key.

### Operations

- **Policy changes** take effect within about a minute and apply to every team at once.
- **Quota.** The central deployments are sized per participant within the free DataZoneStandard quota of the region,
  between a minimum and a maximum per model (see the catalog).
- **Scale.** Twelve participants per spoke account, up to 16 accounts; a Foundry resource holds up to 250 projects.
  Each participant adds about 13 role assignments, within Azure's limit of 4,000 per subscription.
- **Telemetry and budgets** are optional; the script warns and continues if either can't be set.

### One spoke account or several

A Foundry account holds the settings that apply to all its projects: networking, customer-managed keys, diagnostic
settings, and any model deployment. A project holds what's the team's own: its managed identity, connections, agents
and data, and who may use them. Connection names share one namespace per account, which is why they start with the
project name.

This demo puts up to 12 people (24 projects) in each spoke account, so that a whole class deploys quickly. Showing HR
and Engineering side by side doesn't depend on it: two accounts appear in the Foundry portal just the same.

| | One shared spoke account (this demo) | A spoke account per team or workload |
|---|---|---|
| Separate per team | The project: identity, connections, agents and access | Also networking, keys, diagnostics and any deployment |
| Other teams | Reader on the account lists every project's name, not its agents or data | Only the team's own projects |
| A mistake on the account | Affects every team in it | Affects one team |
| Cost | Model tokens split by project through the gateway; costs billed to the account itself land on one shared resource | The same for model tokens; each account's own costs carry its team's tags |
| Onboarding a team | A project, its connections and roles | Also an account, and in production its private endpoint and keys |

Either way, each project's identity holds its team's gateway roles, the models stay in the hub, and the gateway
applies limits per project. Microsoft's
[Foundry rollout guidance](https://learn.microsoft.com/azure/foundry/concepts/planning#choose-foundry-resource-topology)
recommends one resource with many projects for "experimentation-heavy environments, early prototypes", with the
trade-off of a "shared blast radius for production incidents, quota exhaustion, and misconfiguration". Its advice:
"For production, treat isolation as the default." So in production, give each team or major workload its own spoke
account, and a single project its own account only when it needs its own keys or network rules.

## Spend controls

Spend is governed and observed in four places. Cost forecasts aren't part of this design review.

1. **Gateway limits.** Token limits and cost limits per project identity on each alias (table above). A project over
   its cost limit gets `403 LlmCostQuotaExceeded`; over its token limit, 429.
2. **Gateway Monitoring.** Estimated cost by model and caller on the AI Gateway portal's Monitoring page.
3. **Chargeback per team.** The gateway's telemetry in Log Analytics, with
   [`chargeback.kql`](../infra/chargeback.kql): calls and tokens per team, project, cost centre and alias.
   `deploy.ps1` writes a copy with every team project's managed identity to `out/`.
4. **Actual cost.** A monthly Cost Management budget on each demo resource group, with alerts at 50, 80 and 100
   percent of actual cost and 100 percent of forecast cost, and `team` and `cost-center` tags for showback.

The gateway's figures are estimates. Microsoft's [AI Gateway concepts](https://learn.microsoft.com/azure/ai-gateway/concepts):
"Estimated model-spend controls help govern usage; provider billing remains the source for actual charges." Token
spend lands on the central Foundry account, tagged with the platform team's cost centre; team projects carry their
team's tags, and the chargeback query splits token use by project identity.

## GitLab

### The pipeline

[`.gitlab-ci.yml`](../.gitlab-ci.yml) validates every pipeline: Bicep build and lint, PSScriptAnalyzer, Pester and
the Python tests. Its `deploy` and `cleanup` jobs run on demand from the default branch, one at a time:

```yaml
id_tokens:
  AZURE_FEDERATED_TOKEN:
    aud: $CI_SERVER_URL
before_script:
  - az login --service-principal --username "$AZURE_CLIENT_ID" --tenant "$AZURE_TENANT_ID" --federated-token "$AZURE_FEDERATED_TOKEN"
```

GitLab issues a short-lived ID token per job, and Entra ID exchanges it for an access token because the app
registration trusts that GitLab project and branch through a federated credential. The credential's issuer and
audience are the GitLab URL: `https://gitlab.com`, or on GitLab Self-Managed the instance, such as
`https://gitlab.contoso.com`. The job requests its token for the same URL (`$CI_SERVER_URL`), so one pipeline file
works on both. No secret is stored in GitLab or needs rotating. Setup steps:
[Deploy from GitLab](../README.md#deploy-from-gitlab). In production, scope the pipeline's identity tighter:
Contributor plus Role Based Access Control Administrator, constrained so that it can only assign the roles this
design uses.

On GitLab Self-Managed, GitLab's prerequisite applies: "Your GitLab instance must be publicly accessible over the
internet as Azure must connect to the GitLab OIDC endpoint"
([Configure OpenID Connect in Azure](https://docs.gitlab.com/ci/cloud_services/azure/)). For an internal-only
instance, run the `deploy` and `cleanup` jobs on a GitLab Runner hosted in Azure that signs in with its managed
identity instead ([`az login --identity`](https://learn.microsoft.com/cli/azure/authenticate-azure-cli-managed-identity)):
there's still no secret to store.

### The GitLab MCP server behind the gateway

The [GitLab MCP server](https://docs.gitlab.com/user/model_context_protocol/mcp_server/) is generally available on
GitLab.com, GitLab Self-Managed and GitLab Dedicated, at `https://<gitlab host>/api/v4/mcp`. It accepts "an OAuth
access token with the `mcp` scope" or "a fine-grained personal access token with the MCP tool resource and the
Execute permission", and not legacy personal access tokens or project and group tokens. With `-GitLabHost`
(`gitlab.com`, or on Self-Managed the instance, such as `gitlab.contoso.com`), the demo federates it as the gateway's
MCP server `gitlab`:

- **Access first.** Access to the MCP server must be allowed: on GitLab.com for the top-level group, and on GitLab
  Self-Managed by an administrator for the instance
  ([prerequisites](https://docs.gitlab.com/user/model_context_protocol/mcp_server/#prerequisites)). On Self-Managed,
  the AI Gateway must also reach `https://gitlab.contoso.com/api/v4/mcp`. For an internal-only instance, that's a
  private network path: AI Gateway supports "virtual network connectivity for private backends"
  ([AI Gateway](https://learn.microsoft.com/azure/ai-gateway/overview)) through outbound virtual network integration,
  in preview, which reaches "private endpoints, internal load balancers, and peered or on-premises networks"
  ([VNet integration](https://ai.gateway.azure.com/docs/networking/vnet)). This demo doesn't set one up, so until the gateway has a path, leave
  `-GitLabHost` unset.
- **Read-only by default.** The gateway sends GitLab the `X-Gitlab-Enabled-Mcp-Server-Tools` header, so GitLab lists
  only the read-only tools in [`catalog.json`](../infra/catalog.json) (projects, search, merge requests, work items,
  repository files and commits, pipelines and jobs) and `add_branch`, the one write tool the platform team can
  grant. The gateway allows these tools, with a request rate limit per project, and blocks every write tool
  (`gitlab_save_*`, `gitlab_delete_*` and so on), `add_branch` included: agents see it, but the gateway refuses each
  call until the platform team removes it from the blocked tools. The gateway checks blocks on each call, so a grant
  applies within about a minute. Granting through the allowed tools instead wouldn't work live: Foundry agents keep
  their tool lists for several minutes. The token's own permissions still apply: it needs Create on Branch.
- **Why a branch, not an issue.** Foundry agents send every argument of an MCP tool, empty ones included. GitLab
  rejects those empty values in its work item and note tools (`save_work_item` and `save_note`), so an agent can't
  create issues or comments through them. `add_branch` takes only the project, the branch and the source ref.
- **Who gets it.** Only Contoso Engineering projects get a `gitlab` connection and AI Gateway Tools User on it.
- **Whose permissions.** The gateway calls GitLab with one token, and "with a shared backend connection, authorized
  callers use the permissions of that connection" ([AI Gateway concepts](https://learn.microsoft.com/azure/ai-gateway/concepts)).
  Use a dedicated GitLab account with the least project access. GitLab still checks it on every call: "Listing a tool
  does not grant access. Each tool still checks your project and namespace permissions when called."
- **Audit.** "GitLab records an AI audit event for each tool call that an MCP client makes to the GitLab MCP server"
  ([Audit AI events](https://docs.gitlab.com/user/ai-governance/ai-audit-events/)). This is in beta, for Premium and
  Ultimate, behind a feature flag, and needs **Store AI audit events** turned on for the group or project.
- **The token** goes to Azure as a secure deployment parameter and is a write-only gateway header. It comes from the
  `GITLAB_MCP_TOKEN` environment variable or a masked GitLab CI/CD variable, never from the repository.

### GitLab.com or GitLab Self-Managed

Contoso is still adopting GitLab. This design works with either; this is how they compare for it.

| Aspect | GitLab.com | GitLab Self-Managed |
|---|---|---|
| Where code is hosted | **Con:** one shared service, "primarily hosted in Google Cloud Platform's (GCP) `us-east1` region" ([GitLab](https://handbook.gitlab.com/handbook/engineering/infrastructure-platforms/production/architecture/)); choosing a region is only a possible future feature ([Cells](https://handbook.gitlab.com/handbook/engineering/architecture/design-documents/cells/)). GitLab-run hosting in the EU is GitLab Dedicated (below) | **Pro:** wherever Contoso chooses, for example on Azure in Sweden Central ([Install GitLab on Azure](https://docs.gitlab.com/install/azure/)) |
| Who runs and upgrades it | **Pro:** GitLab "hosts and manages" it ([offerings](https://docs.gitlab.com/subscriptions/choosing_subscription/)) | **Con:** Contoso has to "install, administer, and maintain" it ([offerings](https://docs.gitlab.com/subscriptions/choosing_subscription/)); self-hosted GitLab Duo Agent Platform needs GitLab 18.8 or later ([self-hosted models](https://docs.gitlab.com/administration/gitlab_duo_self_hosted/)) |
| GitLab Duo with Contoso's own Foundry models | **Con:** no. Duo uses GitLab-managed models through GitLab's cloud AI Gateway, which "is not a data residency solution" ([AI Gateway](https://docs.gitlab.com/administration/gitlab_duo/gateway/)) | **Pro:** yes, with self-hosted models, such as [GPT-5.1 on Azure OpenAI](https://docs.gitlab.com/administration/gitlab_duo_self_hosted/supported_models_and_hardware_requirements/), behind a self-hosted AI Gateway; Premium or Ultimate ([self-hosted models](https://docs.gitlab.com/administration/gitlab_duo_self_hosted/)) |
| Pipeline sign-in to Azure | **Pro:** OIDC works out of the box ([Configure OpenID Connect in Azure](https://docs.gitlab.com/ci/cloud_services/azure/)) | **Con:** Azure must reach the instance's OIDC endpoint over the internet; otherwise use a runner hosted in Azure with a managed identity ([the pipeline](#the-pipeline)) |
| GitLab MCP server behind the Azure AI Gateway | **Pro:** reachable as is; access is allowed per top-level group ([prerequisites](https://docs.gitlab.com/user/model_context_protocol/mcp_server/#prerequisites)) | **Con:** an administrator allows it for the instance ([prerequisites](https://docs.gitlab.com/user/model_context_protocol/mcp_server/#prerequisites)), and an internal-only instance needs a private network path from the gateway: AI Gateway's outbound virtual network integration, in preview ([VNet integration](https://ai.gateway.azure.com/docs/networking/vnet)) |

[GitLab Dedicated](https://docs.gitlab.com/subscriptions/gitlab_dedicated/) is a middle option: a single-tenant
instance that GitLab hosts and maintains, in an AWS region Contoso chooses, including EU regions such as Frankfurt and
Stockholm ([regions](https://docs.gitlab.com/administration/dedicated/create_instance/data_residency_high_availability/)),
and it can use self-hosted models
([self-hosted models on Dedicated](https://docs.gitlab.com/administration/dedicated/configure_instance/dedicated_self_hosted_models/)).

## Microsoft 365 Copilot and Work IQ

Nothing here is deployed in the demo environment.

- **Work IQ.** "Work IQ is the intelligence layer that grounds Microsoft Copilot and your agents in real-time, shared
  context across your organization. It captures signals from emails, meetings, files, chats, and business systems"
  ([Connect agents to Microsoft 365 with Work IQ](https://learn.microsoft.com/azure/foundry/agents/how-to/tools/work-iq)).
  Contoso's Microsoft 365 Copilot already uses it.
- **Data boundary.** Microsoft's caveat: "When you connect to Work IQ, you might incur costs and data might be sent
  outside the Azure compliance boundary and processed according to the applicable service terms and data handling
  policies." Before enabling it, Contoso should check the full request path against its EU requirement and the
  [EU Data Boundary for Microsoft 365](https://learn.microsoft.com/microsoft-365/enterprise/m365-dr-eu-data-boundary),
  including whether the tenant allows [Copilot flex routing](https://learn.microsoft.com/microsoft-365/copilot/copilot-flex-routing),
  under which Copilot prompts, responses and grounding data "may be processed outside the EU Data Boundary" at peak
  demand ([EU Data Boundary transfers](https://learn.microsoft.com/privacy/eudb/eu-data-boundary-ongoing-partial-transfers)).
- **Through the gateway?** Not in this demo: Work IQ needs the signed-in user's delegated token, while the demo's
  gateway connections use project managed identities.
- **Publishing agents to Microsoft 365 Copilot and Teams.** In the Foundry portal, **Publish** > **Teams and
  Microsoft Copilot** ([Publish agents](https://learn.microsoft.com/azure/foundry/agents/how-to/publish-copilot)).
  **Just you** is available at once; **People in your organization** needs approval in the Microsoft 365 admin
  center, after which the agent appears under **Built by your org**. Microsoft notes that Microsoft 365 and Teams
  then process and store data, including agent responses, under Microsoft 365 terms, and that portal publishing
  isn't supported for projects with public network access disabled (use the REST API).

### Why Foundry agents, when Contoso already has Microsoft 365 Copilot

Contoso's Microsoft 365 Copilot already uses Work IQ over its email, meetings, files and chats. Foundry agents use the
same layer and add Contoso's own agents on top:

- **The same Microsoft 365 context, already governed.** Agents call Work IQ as the signed-in user, and "Microsoft 365
  permissions, sensitivity labels, and compliance policies are enforced automatically", with "no need to manage vector
  stores, data sync jobs, or custom compliance enforcement"
  ([Work IQ API overview](https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/api-overview)). The
  permissions and labels Contoso set up for Copilot carry over.
- **Contoso's own agents.** Their own instructions, Contoso's tools behind the gateway, such as GitLab and the HR
  system, and the central models in the EU Data Zone.
- **Central governance.** The agents' model calls and their other tools go through Contoso's AI Gateway, with its
  guardrail, PII blocklist, token and cost limits, team-scoped access and monitoring.
- **Back where people work.** Agents can be published to Microsoft 365 Copilot and Teams, so employees use them in the
  Copilot they already have.

### What Contoso needs to do

1. **Billing.** Set up usage-based billing for Copilot Credits with an Azure subscription, and a spending policy that
   covers the Work IQ API and the users who'll call it
   ([Enable Work IQ](https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/enable-work-iq),
   [Copilot Credits](https://learn.microsoft.com/microsoft-365/copilot/usage-based-billing-overview-copilot-credits)).
   Contoso's Microsoft 365 Copilot licences meet the per-user licence that Microsoft's
   [quickstart](https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/mcp/quickstart/foundry)
   lists; the Work IQ calls themselves are billed per use: "You pay for use of the Work IQ API through a usage-based
   model that uses Copilot Credits"
   ([Work IQ API overview](https://learn.microsoft.com/microsoft-365/copilot/extensibility/work-iq/api-overview)).
   Without billing, Work IQ calls return 403.
2. **Enable Work IQ, once.** A Global Administrator, activated just in time in Privileged Identity Management, creates
   the Work IQ service principal: `az ad sp create --id fdcc1f02-fc51-4226-8753-f668596af7f7`.
3. **Register the app.** A single-tenant app registration with a client secret and the delegated Work IQ permission
   `WorkIQAgent.Ask`, with tenant-wide admin consent from a Global Administrator. This "gives your Entra admin
   explicit control over which applications can retrieve Microsoft 365 data through Work IQ."
4. **Connect it in Foundry.** Someone with Foundry Project Manager on the project selects **Tools** > **Connect a
   tool** > **Catalog** > **Work IQ MCP**, with the endpoint `https://workiq.svc.cloud.microsoft/mcp`, the app's
   client ID and secret, the tenant's Entra authorize and token URLs, and the scopes
   `api://workiq.svc.cloud.microsoft/WorkIQAgent.Ask offline_access`. Then add the connection's OAuth redirect URL to
   the app registration.
5. **Add it to agents.** Add the Work IQ MCP tool to an agent. Users and the agent's identity need Foundry User on the
   project, and each user may be asked to sign in and consent the first time. "Work IQ doesn't support
   application-only authentication."
6. **Check the data path** against the EU requirement first; see **Data boundary** above.

## Generally available and preview

| Component | Status |
|---|---|
| Azure AI Gateway (`Microsoft.ApiManagement/aigateways`, API 2026-11-01) | Generally available |
| Foundry Models with DataZoneStandard deployments, guardrails and blocklists | Generally available |
| Connected models from AI Gateway in the Foundry portal | Rolling out gradually: check in Contoso's tenant |
| Foundry instant access | Preview; the account setting that turns it off uses API 2026-01-15-preview |
| GitLab MCP server | Generally available |
| Azure Policy: Foundry agents and toolboxes should only use approved tools | Preview |
| AI Gateway outbound virtual network integration, for private backends such as an internal GitLab | Preview |
| GitLab AI audit events for MCP tool calls | Beta |
| Work IQ MCP endpoint | Generally available; the built-in `work_iq_preview` and `retrieve` tools are in preview |
| Publishing Foundry agents to Microsoft 365 Copilot and Teams | Documented without a preview label (29 November 2026) |

## Production hardening

- **Azure Policy.** Assign the built-in **Allowed locations** policy with the EU regions only. Deny model deployments
  that aren't DataZone types, with a custom policy on `Microsoft.CognitiveServices/accounts/deployments/sku.name`
  (Microsoft's [example](https://learn.microsoft.com/azure/foundry/foundry-models/concepts/deployment-types#restrict-deployment-types-with-azure-policy)
  denies one type; use `notIn` with the DataZone types). Restrict models with the built-in
  [model deployment policies](https://learn.microsoft.com/azure/foundry/how-to/model-deployment-policy), and turn
  off instant access at the subscription level. Owners can still add a deployment to a spoke account, for example from
  the Foundry portal, so also deny `Microsoft.CognitiveServices/accounts/deployments` in the spokes resource group:
  teams then reach models only through the gateway. Allow agents only the gateway's MCP endpoints with the built-in
  approved-tools policy, in preview; see [Can a team go around the gateway?](#can-a-team-go-around-the-gateway).
- **Private networking.** Private endpoints for the Foundry accounts with public network access disabled, the
  gateway's virtual network connectivity to private backends, and virtual network integration for Foundry Agent
  Service and the `hr-tools` equivalent.
- **Defender for Cloud** threat protection for the AI services, and **Microsoft Purview** for data classification,
  audit and compliance of AI interactions.
- **Keys and images.** Customer-managed keys for data that Foundry stores, and container images from a private
  registry in the EU instead of a public registry.
- **Identity.** Per-user OAuth for GitLab instead of a shared token, Conditional Access for the people who administer
  the hub, and Privileged Identity Management for the platform team's roles.
- **Operations.** A spoke account per team or major workload ([one spoke account or several](#one-spoke-account-or-several)),
  separate hub environments for development and production, changes only through the pipeline, budget alerts to
  action groups, and the Activity Log and diagnostics in Contoso's central workspace and SIEM.

## In Contoso's Sovereign Landing Zone

This design lands inside a
[Sovereign Landing Zone](https://learn.microsoft.com/azure/azure-sovereign-clouds/public/overview-controls-principles)
(SLZ) rather than beside it. The SLZ's hub is the network hub in the Connectivity subscription: Azure Firewall, VPN
and ExpressRoute gateways, and private DNS. This design's hub is the AI hub, which connects to the network hub like
any other workload.

| In the SLZ | In this design |
|---|---|
| A platform-team service in a landing zone subscription | The AI hub: the gateway, central models, `hr-tools` and telemetry |
| Application landing zone subscriptions | Each team's spoke account and projects |
| Platform DevOps: the Git repository and deployment pipelines | The GitLab pipeline and `catalog.json` |
| Connectivity: the hub network, Azure Firewall, private DNS, ExpressRoute | Private endpoints and DNS for Foundry and the gateway, agents' outbound traffic through the firewall, and the gateway's path to an internal GitLab |
| Management and security: central logs, Microsoft Sentinel, Managed HSM | The gateway's telemetry and the Activity Log in the central workspace and Sentinel, and customer-managed keys for Foundry |
| Sandbox | A pilot such as this demo |

| SLZ control | What it means here |
|---|---|
| Level 1, data residency: allowed locations | Matches the EU-only regions. It governs where resources are created, not where a Global deployment processes prompts, so the design adds DataZoneStandard-only deployments and turns instant access off. |
| Level 2, encryption at rest and in transit | Customer-managed keys per Foundry account, held in Managed HSM: one more reason for a spoke account per team. |
| Level 3, encryption in use | The SLZ implements it "by allowing only specific SKU types" for confidential computing, which these managed AI services aren't. So the AI hub and spokes belong under Corp, which the [SLZ](https://learn.microsoft.com/azure/azure-sovereign-clouds/public/implement-controls-principles#management-group-hierarchy-in-slz) suits to General and Confidential data, with Levels 1 and 2. Its classification requires Level 3 for Secret data. |
| Azure landing zone policies for Corp | `Deny-Public-Endpoints` denies public network access for Cognitive Services and Container Apps, among others ([Corp archetype](https://github.com/Azure/Azure-Landing-Zones-Library/blob/main/platform/alz/archetype_definitions/corp.alz_archetype_definition.json)), so production uses private endpoints and an internal `hr-tools`. The landing zone guardrails for AI services, such as local authentication off and a managed identity, are assigned without enforcement by default; this design meets those two already. |

What this design adds that the SLZ doesn't cover: where prompts are processed, one central guardrail, aliases with
limits per project, tool allow lists and block lists, and the approved-tools policy for agents.

## Open items to confirm

- **Where AI Gateway processes request data.** The gateway resource is in the chosen EU region, but the public AI
  Gateway documentation we checked doesn't state where request data is processed. Confirm with Microsoft before
  stating it.
- **Inline tools.** The approved-tools policy checks agent and toolbox definitions. Confirm whether it also covers
  tools passed in a Responses API call without a saved agent, or rely on outbound network isolation for those.
- **Agent creation with instant access off**, and the attribute names in the gateway's telemetry for the chargeback
  query: both are on the [rehearsal checklist](demo-script.md#rehearsal-checklist).
- **Work IQ with connected models.** Microsoft's Work IQ quickstart assumes a project with a deployed model, but this
  design's team projects only have the gateway's connected models. Confirm that agents on connected models can call
  the Work IQ tool before relying on it.
