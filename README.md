# Govern it: Contoso AI governance on Azure AI Gateway

An architecture overview and live demo of central AI governance for Contoso, built on the AI Citadel blueprint: one
governance hub on Azure AI Gateway, owned by the Contoso platform team, and team spokes in Microsoft Foundry for
Contoso HR and Contoso Engineering. Everything runs in one EU region, and the central models are DataZoneStandard
deployments, so prompts and completions are processed within the EU Data Zone.

You deploy it on your own tenant with one PowerShell script that uses only the Azure CLI, rehearse with it, and
remove it with another.

| Document | For |
|---|---|
| [Architecture](docs/architecture.md) | Contoso's requirements mapped to the design, for the CISO and the Head of Platform Engineering |
| [Demo script](docs/demo-script.md) | The presenter's 60-minute run sheet and rehearsal checklist |
| [Hands-on guide](docs/participant-guide.md) | Optional: participants build and test their own governed agent |
| [Hands-on presenter notes](docs/presenter-guide.md) | Optional: running the hands-on as a workshop |

## What the demo shows

- **Four layers.** A governance hub (aliases, MCP servers, policies, access, central models and guardrail), agent
  operations in team projects, agent management through project managed identities, and a security foundation of
  Entra ID, Azure RBAC and monitoring.
- **Hub and spoke on Azure AI Gateway.** Team projects have no model deployments and no keys. They reach five model
  aliases (`general-chat`, `hr-chat`, `eng-chat`, `premium-chat`, `budget-chat`) and the MCP servers `hr-tools` and
  `learn` through the gateway, which authorizes each project's managed identity per alias and per MCP server.
- **Central controls.** A guardrail with a regex PII blocklist on the central deployments, blocked tools, a restricted
  model, per-project token limits and cost limits, and a live policy change that applies to every team at once.
- **Contoso's requirements.** No training on Contoso data, everything in the EU Data Zone, control and spend tracking,
  GitLab (pipeline and MCP server), and Work IQ for Foundry agents alongside Microsoft 365 Copilot. See
  [Architecture](docs/architecture.md).

## Prerequisites

- **Azure role:** Owner on the subscription, or Contributor plus Role Based Access Control Administrator. The script
  creates role assignments for participants and managed identities.
- **Region:** one of the EU regions where Azure AI Gateway runs: `swedencentral` (default), `francecentral`,
  `northeurope` or `westeurope`. It needs DataZoneStandard quota for gpt-5-mini (2025-08-07), gpt-5.1 (2025-11-13)
  and gpt-5.4 (2026-03-05): at least 30, 20 and 10 capacity units (thousands of tokens per minute). The script checks
  this before it deploys anything.
- **Tools:** PowerShell 7.4 or later (`pwsh`) and the Azure CLI with Bicep (`az bicep install`). Azure Cloud Shell
  has both. On Windows, run the scripts in PowerShell 7, not Windows PowerShell 5.1.
- **Participants:** users in the subscription's Entra tenant, members or guests. By default you're the only one.

## Deploy

```bash
az login
az account set --subscription <subscription ID>
pwsh ./deploy.ps1
```

In a PowerShell 7 session, run `./deploy.ps1` instead. A first run takes about 20 minutes: the hub deploys twice
(the guardrail can reference its PII blocklist only once the blocklist exists), then the spokes, then the telemetry.
At the end the script prints the gateway name and URL, links to the [AI Gateway portal](https://ai.gateway.azure.com)
and the [Foundry portal](https://ai.azure.com), and a table of each participant with their HR and Engineering
project.

| Option | Default | What it does |
|---|---|---|
| `-SubscriptionId` | The current az account | Subscription to deploy to |
| `-Location` | `swedencentral` | EU region for every resource |
| `-Participants` | You | User principal names or object IDs, comma-separated |
| `-Suffix` | None | Short name for a separate environment in the same subscription, such as `rehearsal` |
| `-AlertEmail` | None | Email address for the Cost Management budget alerts |
| `-MonthlyBudget` | `50` | Monthly budget for each demo resource group, in your billing currency |
| `-NoLearnMcp` | Off | Leaves out the public Microsoft Learn MCP server, so no tool call leaves the EU Data Zone |
| `-GitLabHost` | None | Federates the GitLab MCP server of that host, such as `gitlab.com`, or `gitlab.contoso.com` on GitLab Self-Managed, with read-only tools |
| `-EnableInstantAccess` | Off | Keeps Foundry instant access and the Auto model on: the fallback if agent creation needs it |

With `-GitLabHost`, the script reads the GitLab token from the `GITLAB_MCP_TOKEN` environment variable, or asks for
it without echoing it. Use a fine-grained personal access token with the MCP tool resource and the Execute permission,
or an OAuth token with the `mcp` scope; GitLab rejects legacy personal access tokens and project or group tokens. Give
a fine-grained token Read on the resources the read tools use, too: Project, Merge Request, Work Item, Namespace,
Repository, Code, Branch, Commit, Pipeline and Job. Without them, GitLab returns empty results or
`insufficient_granular_scope`. Add Create on Branch for `add_branch`, the one write tool the platform team can unblock
during the demo.
Access to the MCP server must be [allowed](https://docs.gitlab.com/user/model_context_protocol/mcp_server/#prerequisites)
first: on GitLab.com for the top-level group, and on GitLab Self-Managed by an administrator for the instance. On
Self-Managed, the AI Gateway must also reach `https://<instance>/api/v4/mcp`; if the instance is internal only and
the gateway has no network path to it, leave `-GitLabHost` unset.

**What the script does.** It checks your sign-in, resolves each participant with `az ad user show`, and names their
projects `hr-<name>` and `eng-<name>`, where `<name>` is the lowercase part of their sign-in name before the @. A
name longer than 20 characters, or with anything besides letters, digits and hyphens, becomes a shortened prefix plus
4 characters from a hash of the object ID. It stops if two participants would share projects. Then it registers the
resource providers, checks the region for AI Gateway, DataZoneStandard models and quota, purges soft-deleted Foundry
accounts with its names, deploys the hub and the spokes, connects the gateway telemetry to Application Insights,
deletes the global Failure Anomalies alert rule that Application Insights creates, sets the budgets and writes a
chargeback query to `out/`.

**Secrets.** The script generates the key that the gateway sends to `hr-tools` and never prints it. Secure values go
to Azure in a temporary parameters file that only you can read (mode 0600 on macOS and Linux), which it deletes after
each deployment. On a rerun it reads the existing key back, so the HR tools keep working.

## Add participants

Rerun the script with the new participants, or with everyone:

```bash
pwsh ./deploy.ps1 -Participants alex@contoso.com,sam@contoso.com
```

The script converges on what exists. Existing participants keep their projects and their spoke account, because the
number of spoke accounts is fixed on the first run and each participant's account comes from their object ID. Central
capacity is never reduced. Share each participant's project names with them; in the Foundry portal they type
`hr-<their name>` into **Search projects**.

## Run the demo

Present the slides with the [slide script](docs/slide-script.md), then follow the [demo script](docs/demo-script.md),
and rehearse with its checklist first. Deploy a day ahead: a new gateway, telemetry and role assignments can take a
while to settle.

## Deploy from GitLab

[`.gitlab-ci.yml`](.gitlab-ci.yml) validates every pipeline (Bicep build and lint, PSScriptAnalyzer, Pester and the
Python tests). Its `deploy` and `cleanup` jobs run on demand from the default branch. They sign in to Azure with a
GitLab ID token and Microsoft Entra workload identity federation, so no secret is stored in GitLab.

1. Create an app registration and its service principal:

   ```bash
   appId=$(az ad app create --display-name contoso-govern-it-gitlab --query appId -o tsv)
   az ad sp create --id $appId
   ```

2. Add a federated credential for the project's default branch, with your GitLab URL as `issuer` and in `audiences`:
   `https://gitlab.com`, or on GitLab Self-Managed the instance, such as `https://gitlab.contoso.com`. The pipeline
   requests its token for the same URL (`$CI_SERVER_URL`), so `.gitlab-ci.yml` works on both unchanged:

   ```bash
   az ad app federated-credential create --id $appId --parameters '{
     "name": "gitlab-main",
     "issuer": "https://gitlab.com",
     "subject": "project_path:<group>/<project>:ref_type:branch:ref:main",
     "audiences": ["https://gitlab.com"]
   }'
   ```

3. Give the service principal Owner on the subscription, or Contributor plus Role Based Access Control
   Administrator. To resolve participants by name it also needs to read users: the Directory Readers role in Entra
   ID, or the Microsoft Graph `User.Read.All` application permission with admin consent. It needs neither if you give
   each participant as `upn=objectId` in step 4.
4. In GitLab, under **Settings** > **CI/CD** > **Variables**, set `AZURE_CLIENT_ID` (the app ID), `AZURE_TENANT_ID`,
   `AZURE_SUBSCRIPTION_ID` and `GOVERN_PARTICIPANTS`: comma-separated user principal names, or `upn=objectId` pairs
   such as `alex@contoso.com=00000000-0000-0000-0000-000000000000`. Optional:
   `GOVERN_LOCATION`, `GOVERN_SUFFIX`, `GOVERN_ALERT_EMAIL`, and `GITLAB_MCP_HOST` with a masked, protected
   `GITLAB_MCP_TOKEN`. Never commit tokens to the repository.
5. Run the pipeline on the default branch and start the `deploy` job.

On GitLab Self-Managed, GitLab's prerequisite applies: "Your GitLab instance must be publicly accessible over the
internet as Azure must connect to the GitLab OIDC endpoint." For an internal-only instance, run the `deploy` and
`cleanup` jobs on a GitLab Runner hosted in Azure instead, and have them sign in with the runner's managed identity
([`az login --identity`](https://learn.microsoft.com/cli/azure/authenticate-azure-cli-managed-identity)): give that
identity the roles in step 3 instead of creating an app registration. No secret is stored either way.

GitLab's guide for the same setup: [Configure OpenID Connect in Azure](https://docs.gitlab.com/ci/cloud_services/azure/).

## Costs of running the demo

- **Azure AI Gateway:** free up to 10,000 requests per gateway per month. Above that, from 1 January 2027, a gateway
  costs $500 per month, billed hourly (about $16 a day), plus $20 per million requests beyond 10 million.
- **Models:** pay-per-token DataZoneStandard prices for the tokens you use, capped per project by the cost limits on
  `general-chat` and `budget-chat`.
- **HR tools:** one always-on Container Apps replica (0.5 vCPU, 1 GiB).
- **Monitoring:** Log Analytics and Application Insights ingestion.

The gateway's cost limits and its Monitoring page use estimates based on public model prices; the bill comes from
Cost Management, where the script sets a monthly budget on each demo resource group. Delete the demo when you're done.

## Clean up

```bash
pwsh ./cleanup.ps1
```

It lists what it will delete and asks for confirmation. Then it force-deletes the Log Analytics workspace, deletes
the spokes and hub resource groups, and purges the soft-deleted Foundry accounts so their names can be reused. Pass
`-Suffix` for an environment you deployed with one, `-WhatIf` to see what it would delete, or `-Confirm:$false` to
skip the prompt.

## Troubleshooting

- **The region check fails:** the message names what's missing (AI Gateway, a DataZoneStandard model, or quota).
  Request quota ([Manage and increase quotas](https://learn.microsoft.com/azure/foundry/how-to/quota)) or choose
  another EU region with `-Location`.
- **"This demo environment already runs in ...":** the hub can't move, because every team project's connections hold
  the gateway URL. Rerun with that `-Location`, or deploy a separate environment with `-Suffix`.
- **A participant can't be resolved:** use their user principal name or object ID in this tenant. If az is signed in
  to another tenant, run `az account set --subscription <subscription ID>`.
- **Warning `NestedDeploymentShortCircuited`:** expected and harmless. The role modules take each project's managed
  identity, which only exists at run time.
- **`RoleAssignmentExists`:** someone already gave that participant the same role on that scope under another
  assignment. Remove the duplicate and rerun.
- **Telemetry or budgets weren't set:** both are optional, and the script warns and continues. Rerun to retry.
  Budgets aren't available for every subscription type.
- **`deployment_disabled: Instant inference quota is still being initialized for this subscription`:** a prompt went
  to Foundry's default Auto model, which only exists with `-EnableInstantAccess`. Select the connected model ending
  in `/hr-chat` under **Model**, start a new chat and send the prompt again.
- **A redeploy right after cleanup fails because a name is in use:** a soft-deleted account wasn't purged yet. Rerun
  `cleanup.ps1`, or deploy with another `-Suffix`.

More troubleshooting for the agent and the gateway responses (401, 403, 429, `LlmCostQuotaExceeded`) is in the
[hands-on guide](docs/participant-guide.md#troubleshooting).

## Repository layout

| Path | Contents |
|---|---|
| [`deploy.ps1`](deploy.ps1), [`cleanup.ps1`](cleanup.ps1) | Deploy and remove one demo environment with the Azure CLI |
| [`scripts/govern-common.ps1`](scripts/govern-common.ps1) | Names, region and quota planning, and Azure CLI helpers |
| [`infra/`](infra/) | Bicep for the hub, spokes, gateway roles, telemetry and budget; the [catalog](infra/catalog.json) of models, aliases, teams and GitLab tools; the PII patterns; the [chargeback query](infra/chargeback.kql) |
| [`hr-tools/`](hr-tools/) | The synthetic HR MCP server, embedded in its container app |
| [`docs/`](docs/) | Architecture, slide script, demo script and the optional hands-on guides |
| [`tests/`](tests/) | Pester and Python tests |

## Validation

Run the offline checks with PowerShell 7.4 and the Azure CLI with Bicep. They build and lint every template and run
PSScriptAnalyzer and Pester:

```bash
pwsh ./tests/Invoke-Validation.ps1
pip install -r hr-tools/requirements.txt -r tests/requirements.txt
python -m unittest discover -s tests -p 'test_*.py'
```

GitHub Actions runs the same checks on every push. Only a live deployment can confirm the items in the demo script's
[rehearsal checklist](docs/demo-script.md#rehearsal-checklist).
