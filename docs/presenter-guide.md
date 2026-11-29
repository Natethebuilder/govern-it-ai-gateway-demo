# Hands-on presenter notes (optional)

For running the [hands-on guide](participant-guide.md) as a one-hour workshop. For the customer meeting, use the
[demo script](demo-script.md) instead.

## Which account

Use your own account with **Owner**, or **Contributor** plus **Role Based Access Control Administrator**, on the
subscription: the account you deployed with. Participants get Reader on the hub and their spoke account, and
Foundry User on their own two projects, so they can't change the hub. Any policy change you make applies to every
team at once.

The gateway's 403s are enforced on each project's managed identity, so they still happen when the person testing
is a subscription Owner: you can run every step yourself.

## Session plan

| Time | Segment | Presenter |
|---|---|---|
| 0:00–0:10 | Presentation | The four layers, hub and spoke on Azure AI Gateway, the controls; see the [architecture](architecture.md). End with demo A, part 1. |
| 0:10–0:50 | Hands-on | Participants follow steps 1–7 of the guide. |
| 0:50–1:00 | Wrap-up | Demo A, part 2; demo B; recap and questions. |

Before the session, deploy with every participant (`pwsh ./deploy.ps1 -Participants ...`) and share each person's
project names from the script's output.

## During the hands-on (0:10–0:50)

1. **0:10–0:16, step 1.** Tour the AI Gateway portal on screen with the room: **Models** (aliases and their
   policies), **MCP servers** (allow and block lists), **Policies** and **Access**. Then open **Monitoring** in a
   second window and keep it open for the rest of the session.
2. **0:16–0:30, steps 2 and 3.** Build the same `hr-helper` agent live, step by step, for anyone who's stuck:
   **Build** > **Agents** > **New agent** > **Build an agent**, then the model ending in `/hr-chat` before the first
   prompt. Call out the model choice twice; it's the most common mistake.
3. **0:30–0:46, steps 4 and 5.** Participants run the control checks. Call out the 403s, 429s and
   `LlmCostQuotaExceeded` responses as they show up in **Monitoring** > **Policies**. Make no policy changes while
   participants run their checks.
4. **0:46–0:50, step 6.** Show **Access** on screen, then usage and estimated cost in **Monitoring** by caller and
   model, and say that the bill comes from Cost Management.

## Demo A: onboard a team

Part 1, at the end of the presentation, so the role has propagated by the wrap-up:

1. In the [Foundry portal](https://ai.azure.com/), create a project `finance-demo` in the spoke account
   `govern-spoke-00-...` in `rg-govern-spokes`.
2. Connect it to the gateway. If the Azure AI Gateway integration is available, open **Manage** > **Gateways** >
   **Azure AI Gateway**, select the Contoso gateway, add `finance-demo` as a consuming project with **Managed
   identity** authentication, and select the aliases `general-chat` and `premium-chat`. Otherwise use the project's
   **Connections** > **Add connection** > **Model** > **AI Gateway** with the same choices. If asked for a
   connection name, use `finance-demo-gateway`.
3. Give the project's identity a role on `general-chat` only. In the
   [AI Gateway portal](https://ai.gateway.azure.com/), **Access** > **Add role assignment**, select the managed
   identity of `finance-demo`, allow it to invoke models, and scope it to the alias `general-chat`. If the dialog
   offers only gateway-wide access, cancel and use the Azure CLI, with the gateway resource ID from the deploy
   output and the project's resource ID from its **Overview**:

   ```bash
   principal=$(az rest --method get --url "<project resource ID>?api-version=2025-06-01" --query identity.principalId -o tsv)
   az role assignment create --role a6b68e3d-a1f0-4c60-8678-237c050cf4ea \
     --assignee-object-id "$principal" --assignee-principal-type ServicePrincipal \
     --scope "<gateway resource ID>/workspaces/default/aliases/general-chat"
   ```

   The role ID is AI Gateway Models User.

Part 2, at the wrap-up: in `finance-demo`, **Build** > **Models** > **Deployments** > **Connections**, select the
`general-chat` row, then **Open in playground**, and send a prompt: it answers. Do the same with the `premium-chat`
row: 403.

Explain the difference: the connection's alias list only controls what the project **sees**; the gateway role
controls what it can **call**. Listing `premium-chat` without a role gives a model that's visible but restricted by
policy. Onboarding took a project, a connection and one alias-scoped role: no model deployment and no key. To make
it permanent, add the team to [`catalog.json`](../infra/catalog.json) instead.

## Demo B: change a policy live

A before and after that participants run themselves:

1. Everyone opens `hr-helper`, starts a new chat and asks *How many days of annual leave do I get?* The answer: 25
   days.
2. In the AI Gateway portal, **MCP servers** > `hr-tools`, edit its tools, add `hr_get_leave_policy` to the blocked
   tools and save. Wait about a minute: changes take 20 to 60 seconds to apply.
3. Everyone starts a new chat and asks again. The call is now blocked by the gateway. The new chat matters: in the
   old one, the agent reuses its earlier answer.
4. Show the blocked calls in **Monitoring**, then remove `hr_get_leave_policy` from the blocked tools again. Leave
   `hr_update_salary` blocked.

Don't use `hr_lookup_employee` for this demo: its "before" already ends in the personal-data block.

A rerun of `deploy.ps1` restores every alias and MCP server to the values in code, because each deployment replaces
them whole.

## Expected outcomes

| Guide step | Expected result | Enforced by |
|---|---|---|
| 1. Tour | Five aliases, two or three MCP servers, alias- and server-scoped roles per project; nothing can be saved | Reader on the hub resource group |
| 2. HR project | No deployments; `hr-<name>-gateway` lists four aliases; `hr-<name>-learn` and `hr-<name>-hr-tools` | Spoke project template |
| 3. Agent | Leave answer (25 days, up to 5 carried over) from `hr_get_leave_policy`; Learn answer from `learn_microsoft_docs_search` | Models User on `hr-chat`, Tools User on `learn` and `hr-tools` |
| 4. Personal data | The tool returns contact data; the answer repeating it is blocked by the content filter | Central guardrail and the blocklist `govern-pii-patterns` |
| 4. Blocked tool | `hr_update_salary` and `learn_microsoft_code_sample_search` are blocked by the gateway | MCP server block lists |
| 4. Restricted model | `premium-chat` returns 403 | No role on the alias |
| 4. Budget | `budget-chat` returns 403 `LlmCostQuotaExceeded` after a handful of answers | Hourly cost limit per project identity |
| 5. Engineering | `eng-chat` answers; `hr-chat` returns 403; no HR tools | Team-scoped roles |
| 6. Monitoring | Requests, tokens, estimated cost and policy outcomes per caller | Telemetry exporter to Application Insights |

## Costs and cleanup

See [Costs of running the demo](../README.md#costs-of-running-the-demo) and [Clean up](../README.md#clean-up).
