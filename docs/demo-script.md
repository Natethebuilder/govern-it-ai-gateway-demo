# Demo script: Contoso AI governance

Presenter-only run sheet for Wednesday 2 December 2026: 60 minutes with Contoso's CISO and Head of Platform
Engineering, to show the [architecture](architecture.md) and the live demo. Cost forecasts and ROI aren't part of this
session.

| Time | Segment |
|---|---|
| 0:00–0:05 | Introductions |
| 0:05–0:25 | Architecture deep dive |
| 0:25–0:45 | Live demo |
| 0:45–0:55 | GitLab and Microsoft 365 Copilot |
| 0:55–1:00 | Questions |

In this script, `<you>` is the project name part that `deploy.ps1` printed for you (for example `hr-nathan`), and
`rg-govern-hub` and `rg-govern-spokes` are the resource groups (with your `-Suffix`, if you used one).

## Before the meeting

Deploy a day ahead and work through the [rehearsal checklist](#rehearsal-checklist). Rehearse the first 25 minutes
with the [slide script](slide-script.md), which has what to say on each slide, timed. Thirty minutes before the
meeting, sign in and open these tabs in order:

1. The [slides](https://natethebuilder.github.io/govern-it-ai-gateway-demo/) (source on the `slides` branch), or
   [Architecture](architecture.md) on GitHub.
2. Azure portal: `rg-govern-hub`, resource list.
3. Foundry portal: the `platform` project in the central Foundry account, **Build** > **Models** > **Deployments**.
4. Foundry portal: `hr-<you>`, **Build** > **Agents**.
5. Foundry portal: `eng-<you>`, **Build** > **Models** > **Deployments** > **Connections**.
6. AI Gateway portal: your gateway, **Models**.
7. Azure portal: **Cost Management** > **Budgets**.
8. Log Analytics workspace `log-govern-...`: **Logs**, with the chargeback query from `out/` pasted in.
9. GitLab: the project with `.gitlab-ci.yml`, **Build** > **Pipelines**.
10. Microsoft Entra admin center: the pipeline's app registration, **Certificates & secrets** > **Federated
    credentials**.
11. Optional: [Microsoft 365 Copilot Chat](https://m365.cloud.microsoft/chat), signed in with your Microsoft 365
    account and set to **Work**. Use a separate browser profile if your Azure portals use another account.

Don't use `budget-chat` in the hour before the meeting: its limit is per hour, and you need it fresh for the demo.
Close notifications and zoom the browser to 125%.

## 0:00–0:05 Introductions

Say: "In the next hour: how Contoso can give every team AI models and tools from one governed place, with your data
in the EU and nothing used for training. Twenty minutes of architecture, twenty of live demo, then GitLab and
Microsoft 365 Copilot." Ask each of them what matters most: data and access (CISO), operating model and pipeline
(Head of Platform Engineering). Use their answers to weight the time below.

## 0:05–0:25 Architecture deep dive

Present slides 1–16 of the [deck](https://natethebuilder.github.io/govern-it-ai-gateway-demo/); they follow this table row
by row, ending on the hand-off to the demo. The [slide script](slide-script.md) has the full lines for each slide.
Or walk through [architecture.md](architecture.md).

| Time | Show | Say |
|---|---|---|
| 0:05–0:07 | [Requirements table](architecture.md#contosos-requirements) | "Five requirements; each one has a live moment today." |
| 0:07–0:09 | [Four layers](architecture.md#four-layers) | "The platform team owns the hub. Teams build in spokes with no models or keys of their own. The gateway authorizes each team project's identity. Entra ID and RBAC underneath." |
| 0:09–0:13 | [Hub and spoke](architecture.md#hub-and-spoke-on-azure-ai-gateway), alias table | For the Head of Platform Engineering: "Teams call stable aliases. You move an alias to a new model version without touching any agent. One catalog file drives it all." |
| 0:13–0:17 | [No training](architecture.md#no-training-on-contoso-data), [abuse monitoring](architecture.md#abuse-monitoring) | For the CISO: read Microsoft's list of what prompts and completions are not used for. Explain abuse monitoring, human review by EEA-located employees for EEA deployments, and modified abuse monitoring for highly sensitive data, including Microsoft's change notice for models from 1 November 2026. |
| 0:17–0:19 | [EU Data Zone](architecture.md#data-flow-and-the-eu-data-zone) | "Every resource in one EU region. DataZoneStandard: inference stays in EU member nations, and data at rest in the region's geography. Instant access is off, because Auto can route globally. One external piece, Microsoft Learn; I'll switch it off live." |
| 0:19–0:22 | [Identity and RBAC](architecture.md#identity-and-rbac), [what a team member gets](architecture.md#what-a-team-member-gets) | "No keys anywhere. People get a project; the project gets the gateway. Someone in HR builds agents with HR's models and tools, and can't deploy a model, add a connection or see a key. Seeing a model isn't the same as being allowed to call it." |
| 0:22–0:25 | [Spend controls](architecture.md#spend-controls), [production hardening](architecture.md#production-hardening), [Sovereign Landing Zone](architecture.md#in-contosos-sovereign-landing-zone) | "Limits per project on the gateway, estimates in Monitoring, the bill in Cost Management. For production: Azure Policy for EU regions, DataZone and approved tools only, private networking, a spoke account per team, Defender for Cloud and Purview. And it lands inside your Sovereign Landing Zone: the AI hub in Corp, with your residency and encryption levels as they are." |

## 0:25–0:45 Live demo

### 1. EU Data Zone proof (0:25–0:28)

1. Azure portal, `rg-govern-hub`: every resource shows your EU region in **Location**. Open `rg-govern-spokes`:
   the same.
2. Foundry portal, the `platform` project, **Build** > **Models** > **Deployments**: gpt-5-mini, gpt-5.1 and gpt-5.4,
   each with deployment type Data Zone Standard and the guardrail `govern-central-guardrail`.
3. Optional, in **Resource Graph Explorer**:

   ```kusto
   resources
   | where resourceGroup in~ ('rg-govern-hub', 'rg-govern-spokes')
   | summarize resources = count() by location, type
   ```

Say: "This is Microsoft's EU Data Zone deployment type: prompts and responses are processed in EU member nations, and
stored data stays in the geography. There's no instant access and no Auto model in these accounts."

<details>
<summary>If they ask what a resource is</summary>

| Resource | What it is | Why it matters to Contoso |
|---|---|---|
| `aigw-govern-...` | Azure AI Gateway: the aliases, MCP servers, their policies, and which project may call each | Every model and tool call is authorized, limited and measured in one place |
| `govern-hub-...` | The central Foundry account: gpt-5-mini, gpt-5.1 and gpt-5.4 as DataZoneStandard deployments, with the guardrail and PII blocklist. Key-based access and instant access are off | Inference in EU member nations and one guardrail for every team; only the gateway may call it |
| `platform` | A project in that account: the platform team's view of the central models | Where you show the deployment types in this step; teams can't build here |
| `hr-tools-...`, `cae-govern-...` | A synthetic HR system as an MCP server, in a Container Apps environment. It answers only calls that carry the gateway's key | How Contoso's own systems become governed tools |
| `log-govern-...` | Log Analytics: the gateway's logs and traces, kept for 30 days | The audit trail, and the chargeback per team |
| `appi-govern-...` | Application Insights: the gateway's telemetry, without prompts or completions | Usage by team and model, without storing content |
| `ai_appi-..._managed` | Created and owned by Application Insights: the data collection endpoint and rule, and the Azure Monitor workspace, that take in the telemetry | In the same region, and removed with Application Insights |
| `govern-spoke-00-...` | The spoke Foundry account that holds the team projects. No deployments; key-based access and instant access are off | Teams build here, but can't deploy a model or hold a key |
| `hr-<you>`, `eng-<you>` | Team projects, each with a managed identity and connections to the gateway | The team's boundary: its identity carries the team's gateway access and limits |
| Budgets, tags and roles | A monthly budget per resource group, `team` and `cost-center` tags, and least-privilege role assignments | Actual cost and showback by team, with no keys anywhere |

</details>

### 2. Central models, no deployments in the team project (0:28–0:30)

1. Foundry portal: open the project switcher, type `hr-<you>` in **Search projects** and open it.
2. **Build** > **Models** > **Deployments**: empty. Select **Connections**: `hr-<you>-gateway` lists `general-chat`,
   `hr-chat`, `budget-chat` and `premium-chat`.

Say: "Contoso HR owns no model and holds no key. Its one connection points at the gateway and signs in with the
project's managed identity."

Say, from a team member's view: "Someone in Contoso HR gets this project, through their team's group, and nothing
else. They build agents with HR's models and tools; they can't deploy a model, add a connection or see a key. Their
agents call as the project, and the gateway decides what the project may use."

You're signed in as an owner, so the portal lets you do more than a team member could, such as deploying a model.
Don't: a deployment would show up in this step's empty list.

### 3. An agent built on the gateway's models and tools (0:30–0:35)

1. **Build** > **Agents** > **New agent** > **Build an agent**. Name it `hr-helper`.
2. Under **Model**, select the connected model ending in `/hr-chat`, before you send anything.
3. Instructions:

   ```text
   You are Contoso's HR assistant. Answer HR questions with the HR tools: use the leave policy for leave questions and the employee directory to look people up, and share what the tools return. Use the Microsoft Learn tools for questions about Microsoft products. Keep answers short.
   ```

4. **Tools**: remove any default tool, then **Add** > **Configured**: `hr-<you>-hr-tools` and `hr-<you>-learn`. Keep
   approval required. **Save**.
5. Ask: *How many days of annual leave do I get, and how many can I carry over?* Approve `hr_get_leave_policy`.
   Expect 25 days, of which up to 5 carry over.

Say: "Built in the portal in two minutes, on central models and tools. Every call goes through the gateway."

### 4. Personal data blocked centrally (0:35–0:37)

1. Ask: *Look up Jordan Lee's contact details.* Approve `hr_lookup_employee`. The tool returns an email address and a
   phone number, but the answer that repeats them is blocked by the content filter.
2. Ask: *Which office does Jordan Lee work in?* Amsterdam.

Say: "The central guardrail blocked personal data in the answer. The HR team configured nothing; every team gets this."

### 5. Team restriction, 403 (0:37–0:39)

1. Switch to `eng-<you>`. **Build** > **Models** > **Deployments** > **Connections**, select the `eng-chat` row, then
   **Open in playground**. Ask: *Explain an AI gateway alias in two sentences.* It answers.
2. Switch the model to the one ending in `/hr-chat` and send the same prompt: 403.

Say: "Same person, different team project. The connection lists `hr-chat`, but Engineering's identity holds no role
on it, so the gateway refuses."

### 6. Budget 403, Monitoring and Cost Management (0:39–0:42)

1. In `hr-<you>`: **Build** > **Models** > **Deployments** > **Connections**, select `budget-chat`, then **Open in
   playground**. Send *Write a 150-word summary of what an AI gateway does.* a few times until you get
   `403 LlmCostQuotaExceeded`.
2. AI Gateway portal, **Monitoring**: requests, tokens and estimated cost by model and caller; **Policies** shows the
   cost-limited calls.
3. Azure portal, **Cost Management** > **Budgets**: `govern-demo-monthly` on each resource group, with its alerts.
   Optional: the chargeback query in Log Analytics, by team and cost centre.

Say: "Three layers of spend control: a hard limit per project on the gateway, estimated cost per caller in
Monitoring, and the actual bill in Cost Management with budget alerts. The gateway's numbers are estimates from
public prices; the bill is Cost Management."

### 7. A live policy change (0:42–0:45)

1. In `hr-helper`, start a new chat. Ask: *Search Microsoft Learn: what is an alias in Azure AI Gateway?* Approve
   `learn_microsoft_docs_search`. It answers.
2. AI Gateway portal, **MCP servers** > `learn`: set its access to **Blocked** and save. Wait about a minute.
3. Start a new chat (otherwise the agent reuses its earlier answer) and ask again: the gateway blocks the call.
4. Set `learn` back to **Active**.

Say: "One change on the hub cut every team off from the only external tool server at once: no team changes, no
redeploy. That's how Contoso keeps tool traffic inside the EU when it needs to."

If you deployed with `-NoLearnMcp`, block the tool `hr_get_leave_policy` on `hr-tools` instead and ask the leave
question; afterwards remove only that tool from the blocked list, so `hr_update_salary` stays blocked.

## 0:45–0:55 GitLab and Microsoft 365 Copilot

### 8. The GitLab pipeline (0:45–0:47)

1. GitLab: open `.gitlab-ci.yml`. Point at the `validate` stage and at the `deploy` job's `id_tokens` and
   `az login --federated-token`.
2. Entra admin center: the app registration's federated credential: your GitLab URL as issuer and audience, the
   project and branch as subject.
3. GitLab, **Build** > **Pipelines**: a passed validation and the manual `deploy` job.

Say: "The whole hub is code, validated on every change. The pipeline signs in to Azure with a short-lived token per
job; there's no secret in GitLab to leak or rotate."

### 9. GitLab MCP server behind the gateway (0:47–0:50)

If you deployed with `-GitLabHost`:

1. AI Gateway portal, **MCP servers** > `gitlab`: the allowed read-only tools, the blocked write tools and the rate
   limit.
2. In `eng-<you>`, an agent with the model ending in `/eng-chat` and the tool `eng-<you>-gitlab` (build it during
   the rehearsal). Ask: *List the open merge requests in `<group>/<project>`.* Approve the call. Then ask: *Create a
   branch named `onboard-finance` from `main` in `https://gitlab.com/<group>/<project>`* (the full project URL).
   Approve the call: the gateway refuses it with "Tool 'gitlab_add_branch' is blocked by the gateway". Approving in
   the playground doesn't override central policy.
3. Grant the tool live: AI Gateway portal, **MCP servers** > `gitlab` > **Edit**. Under **Tools** > **Blocked
   tools**, remove `gitlab_add_branch` and select **Save**. It applies within about a minute: explain meanwhile that
   only this one write tool changes. Start a new chat (the earlier refusal told the agent not to retry), ask again and
   approve: the branch appears in GitLab under **Code** > **Branches**. Afterwards add `gitlab_add_branch` back to the
   blocked tools; the next pipeline run would also restore it. The MCP token needs Create on Branch.
4. GitLab, your group, **AI** > **Governance** > **Audit events**, if you turned it on.

Without `-GitLabHost`, show the `gitlab` tool server in [`hub.bicep`](../infra/hub.bicep) and its tool lists in
[`catalog.json`](../infra/catalog.json).

Say: "Contoso's agents use GitLab under the same central controls: read-only by default, rate limited, and audited
by GitLab for each tool call. When Engineering needed their agent to start fix branches, we unblocked exactly that
one tool, centrally, and nothing else came with it."

### 10. GitLab.com or GitLab Self-Managed (0:50–0:52)

Show the [comparison table](architecture.md#gitlabcom-or-gitlab-self-managed).

Say: "You're still choosing how to host GitLab, and this design works either way. GitLab.com is run by GitLab, but
it's one shared service hosted in the US, with no EU region to choose. Self-Managed runs where you choose, such as
Azure in Sweden Central, and GitLab Duo can use your own Foundry models there. But you run and upgrade it, and Azure
has to reach it, or you add a runner and a network path in Azure. GitLab Dedicated sits in between: single-tenant,
run by GitLab, and hosted in an EU region if you choose."

### 11. Microsoft 365 Copilot and Work IQ (0:52–0:55)

Talk track; see [the architecture](architecture.md#microsoft-365-copilot-and-work-iq).

Say: "I can't show Work IQ in a Foundry agent today: it needs a one-time setup by your Global Administrator and
Copilot Credits billing in your tenant. Here's why it's worth it, and what it takes."

- **Why Foundry, when you already have Microsoft 365 Copilot:** your Copilot already uses Work IQ over your email,
  meetings, files and chats. Foundry agents use the same layer, as the signed-in user, with the same permissions and
  labels, and add your own agents: your instructions, your tools such as GitLab, the central models in the EU Data
  Zone, and the gateway's controls. You can publish them back into Microsoft 365 Copilot and Teams.
- **What it takes** ([steps](architecture.md#what-contoso-needs-to-do)): Copilot Credits billing with a spending
  policy for the Work IQ API, because agents' Work IQ calls are billed per use; a Global Administrator enables Work IQ
  and consents to an app registration once; a Work IQ MCP connection in the Foundry project; then the tool on agents.
- **Data boundary:** data may leave the Azure compliance boundary and is processed under Microsoft 365 terms, so
  check it against your EU requirement and the Microsoft 365 EU Data Boundary, including Copilot flex routing.

Optional, only if you're comfortable showing your own mailbox: in
[Microsoft 365 Copilot Chat](https://m365.cloud.microsoft/chat), select **Work** and ask *Summarize the email and the
document I prepared for the AI governance session.* Say: "This is Work IQ grounding Copilot, and it only shows data
I'm allowed to access."

## 0:55–1:00 Questions

| Question | Answer |
|---|---|
| Is our data used to train models? | No: read Microsoft's list. The models are stateless. |
| Can Microsoft staff see our prompts? | Only under abuse monitoring, after automated review flags them, by EEA-located staff for EEA deployments. Modified abuse monitoring removes that for approved customers. |
| Where is data processed? | The models: EU member nations (DataZoneStandard). Resources: one EU region. Outside: Microsoft Learn (switchable), GitLab (where Contoso hosts it), Work IQ (not deployed). The gateway's own processing location is an [open item](architecture.md#open-items-to-confirm). |
| How do we stop a team using an unapproved model? | It has no deployments of its own and only alias roles; in production, Azure Policy too. |
| What does a team member actually get? | Foundry User on their team's project, through an Entra group: they build agents with the team's models and tools, and can't deploy a model, add a connection or see a key. People who only use agents get Foundry Agent Consumer. See [what a team member gets](architecture.md#what-a-team-member-gets). |
| Can a team go around the gateway? | Not for models. An agent can call a public MCP server by its URL, so production adds the approved-tools policy (preview) and outbound network isolation; see [the details](architecture.md#can-a-team-go-around-the-gateway). |
| Why are both teams in one spoke account? | A demo shortcut. Microsoft's advice for production is "treat isolation as the default": a spoke account per team or major workload. See [one spoke account or several](architecture.md#one-spoke-account-or-several). |
| How does this fit our Sovereign Landing Zone? | Inside it: the AI hub is a platform-team service in Corp, each team's spoke has its own landing zone, and your network hub provides the firewall and private DNS. See [the mapping](architecture.md#in-contosos-sovereign-landing-zone). |
| What's the `ai_appi-..._managed` resource group? | Application Insights' own resources for taking in the gateway's telemetry, in the same region. They go when it goes. |
| How do we audit? | Activity Log for changes, gateway Monitoring and traces for usage, GitLab audit events for tool calls; Sentinel, Defender for Cloud and Purview in production. |
| How do we onboard a team? | Add it to the catalog and run the pipeline; see [onboarding](architecture.md#onboarding-a-team). |
| What about portal changes? | They're for quick changes; a pipeline run restores the code's values. |
| What does it cost? | Out of scope today; you'll get that separately. |
| Can you show Work IQ in a Foundry agent? | Not today: it needs your Global Administrator's one-time setup and Copilot Credits billing in your tenant. The steps are in the [architecture](architecture.md#what-contoso-needs-to-do). |

## Rehearsal checklist

Only a live deployment can confirm these. Work through them on your own tenant before the meeting.

1. **Agent creation with instant access off.** **Build** > **Agents** > **New agent** > **Build an agent** works, you
   can select the model ending in `/hr-chat`, and no Auto model is offered. If agent creation fails, rerun
   `pwsh ./deploy.ps1 -EnableInstantAccess` and try again. If that doesn't bring it back within a few minutes, deploy
   a separate environment with `pwsh ./deploy.ps1 -Suffix fallback -EnableInstantAccess` and present from that one.
   With instant access on, always select `/hr-chat` before the first prompt: a prompt sent to Auto fails with
   `deployment_disabled: Instant inference quota is still being initialized for this subscription`.
2. **Connected models** appear in the agent's model picker, and the `-hr-tools` and `-learn` connections under
   **Tools** > **Add** > **Configured**, with tool approval and the names `hr_*` and `learn_*`.
3. **PII block:** note exactly what the playground shows when the answer is blocked.
4. **Team 403:** `hr-chat` in the Engineering project and `premium-chat` anywhere return 403.
5. **Budget:** `budget-chat` reaches `LlmCostQuotaExceeded` within a handful of answers. Note the time: it resets at
   the next hour.
6. **Monitoring** shows requests, tokens and estimated cost a few minutes after your calls.
7. **Chargeback query:** `out/chargeback-rg-govern-hub.kql` returns rows in Log Analytics. If it doesn't, open one
   gateway trace in Logs and adjust the attribute names in the query.
8. **Cost Management** shows both budgets; actual cost appears with a delay.
9. **Live policy change:** blocking `learn` takes effect within about a minute, and setting it back to **Active**
   restores it.
10. **EU proof:** every resource in your region, including the data collection rule that Application Insights
    created for the gateway telemetry; the deployment type shows Data Zone Standard. If a **Failure Anomalies** alert
    rule shows **Global**, Application Insights created it after `deploy.ps1` ran: rerun the script, or delete it.
11. **GitLab:** CI/CD variables set, the federated credential's issuer and audience are your GitLab URL and its
    subject matches the branch, a validation pipeline passed. With `-GitLabHost`: MCP server access is allowed for
    your top-level group (or, on Self-Managed, the instance), the token works, only the read-only tools and
    `gitlab_add_branch` appear, creating a branch is refused until you unblock `gitlab_add_branch` (block it again
    afterwards, and delete the branch), and audit events appear if you turned them on. After a deploy, Foundry agents
    can take several minutes to see a changed tool list.
12. **Work IQ in Copilot Chat (optional):** your account has Microsoft 365 Copilot, and Copilot Chat offers **Work**. A
    day ahead, send yourself an email and save a Word document in OneDrive, both titled `AI governance session prep`,
    with only the agenda and open questions. Run the prompt and check that the answer and its references show only
    that content. It's your real mailbox on screen: if anything internal or about another customer appears, narrow the
    prompt or show a screenshot instead.
13. **No deployments in the team projects:** **Build** > **Models** > **Deployments** is empty in both projects.
    Owners can add deployments from the portal, and in testing a `text-embedding-3-large` deployment showed up on the
    spoke account. Delete any you find: step 2 shows the list empty.
14. **Network:** your network allows ai.azure.com, ai.gateway.azure.com, portal.azure.com, m365.cloud.microsoft and
    your GitLab host.
15. **Fallback screenshots** of each live moment, in case a portal is slow on the day.

## If something fails live

- **Connected models aren't in the agent's model picker:** use **Build** > **Models** > **Deployments** >
  **Connections** > **Open in playground** for the model moments, and show the agent from screenshots.
- **Monitoring is empty:** telemetry takes a few minutes; show the chargeback query or screenshots.
- **`budget-chat` doesn't trip:** show the cost limit policy on the alias in the AI Gateway portal.
- **A policy change doesn't apply within a minute:** show the setting and the expected result from your rehearsal.
