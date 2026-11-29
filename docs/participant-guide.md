# Hands-on: govern Contoso's AI with Azure AI Gateway (optional)

An optional hands-on for people who want to try the governance hub themselves: you build an agent for Contoso HR
from governed models and tools, trigger each central control, and then switch to Contoso Engineering. You only use
the Foundry portal and the Azure AI Gateway portal: no code, and nothing to deploy.

The Contoso platform team runs one governance hub for every team: an Azure AI Gateway in front of central Foundry
models and MCP tools, with central guardrails, budgets and access rules. You work in two team projects, HR and
Engineering. Neither has a model deployment or a key of its own; everything comes through the gateway.

## Before you start

> **Pick the model before your first prompt.** A new agent might start on another model, such as Foundry's default
> Auto model, which doesn't go through the gateway. Select the connected model ending in `/hr-chat` under **Model**
> before you send anything.

Your presenter gives you:

| Value | What it is |
|---|---|
| Your HR project | `hr-<your name>`, where `<your name>` is the part of your sign-in name before the @ |
| Your Engineering project | `eng-<your name>` |
| The gateway | The name of the Contoso AI Gateway |
| The hub resource group | Where the hub lives, usually `rg-govern-hub` |

If your name is longer than 20 characters, or has anything besides letters, digits and hyphens (such as a dot), your
project names are shortened and end in a 4-character code; use the names from your presenter.

You have **Foundry User** on your two projects only, and **Reader** on the hub resource group and on the Foundry
account that hosts your projects. You can look at the hub but not change it. Your projects call the gateway with
their own managed identities, so you never handle a key.

Use a browser signed in with your account, with the [Foundry portal](https://ai.azure.com/) and the
[Azure AI Gateway portal](https://ai.gateway.azure.com/) open. Model calls are billed to the presenter's
subscription; you don't need a subscription of your own. Portal labels can differ slightly from this guide.

## Steps (40 minutes)

| Step | Time |
|---|---|
| 1. Tour the hub | 6 minutes |
| 2. Open your HR project | 4 minutes |
| 3. Build an HR agent from governed models and tools | 10 minutes |
| 4. Trigger the central controls | 10 minutes |
| 5. Switch to Engineering | 6 minutes |
| 6. Check usage and estimated cost | 3 minutes |
| 7. Wrap up | 1 minute |

### 1. Tour the hub (6 minutes)

1. Open the [Azure AI Gateway portal](https://ai.gateway.azure.com/) and select the Contoso gateway in the gateway
   switcher. Everything opens, but nothing saves: you have Reader.
2. Open **Models**. The backend models come from one provider, `central-foundry`, the platform team's Foundry
   account. Teams never call backend models directly; they call aliases:

   | Alias | Backend model | Who may call it | Policies per project |
   |---|---|---|---|
   | `general-chat` | gpt-5-mini | every team | token rate limit and daily budget |
   | `hr-chat` | gpt-5-mini | Contoso HR | token rate limit |
   | `eng-chat` | gpt-5.1 | Contoso Engineering | token rate limit |
   | `budget-chat` | gpt-5-mini | every team | a deliberately tiny hourly budget |
   | `premium-chat` | gpt-5.4 | nobody: restricted | none needed |

   Open `budget-chat` and find its **Cost limit** policy, then open `hr-chat` and find its **Token rate limit**. Both
   count per caller identity, so each project has its own counters.
3. Open **MCP servers**. `hr-tools` is a synthetic HR directory hosted in the hub; its salary-update tool is blocked.
   `learn` federates the public Microsoft Learn server: documentation search and fetch are allowed, code-sample search
   is blocked. Each has a request rate limit.
4. Open **Access**. Each team project's managed identity holds **AI Gateway Models User** on single aliases and **AI
   Gateway Tools User** on single MCP servers. Find your two projects' identities. Nobody holds a role on
   `premium-chat`.

### 2. Open your HR project (4 minutes)

1. In the [Foundry portal](https://ai.azure.com/), open the project switcher. It lists every project in your spoke
   Foundry account, other people's too. Type `hr-<your name>` into **Search projects** and open your project.
2. **Build** > **Models** > **Deployments**: the project has no deployments. Select **Connections**: the connection
   `hr-<your name>-gateway` lists `general-chat`, `hr-chat`, `budget-chat` and `premium-chat`. Connected models show
   as `<connection>/<alias>`; this guide names them by the alias after the slash.
3. Seeing a model doesn't mean you may call it: the gateway decides. All connections point at the gateway and
   authenticate with the project's managed identity. Connection names start with the project's name, because all
   projects in a Foundry account share one set of connection names.

### 3. Build an HR agent from governed models and tools (10 minutes)

1. **Build** > **Agents** > **New agent** > **Build an agent**. Name it `hr-helper`.
2. Under **Model**, select the connected model ending in `/hr-chat`, before you send any prompt. It's listed with
   the project's connected models, not with deployments.
3. Replace the instructions with:

   ```text
   You are Contoso's HR assistant. Answer HR questions with the HR tools: use the leave policy for leave questions and the employee directory to look people up, and share what the tools return. Use the Microsoft Learn tools for questions about Microsoft products. Keep answers short.
   ```

4. In **Tools**, remove any tool the agent started with, such as web search, so that every tool goes through the
   gateway. Select **Add**, and on the **Configured** tab add the connections ending in `-hr-tools` and `-learn`.
   Keep approval required so you see each call. **Save** the agent.
5. Ask *How many days of annual leave do I get, and how many can I carry over?* and **Approve** the
   `hr_get_leave_policy` call. Expect 25 days, of which up to 5 carry over.
6. Ask *Search Microsoft Learn: what is an alias in Azure AI Gateway?* and approve `learn_microsoft_docs_search`.

To come back to the agent later: **Build** > **Agents**, select `hr-helper`, then **Open in playground**.

### 4. Trigger the central controls (10 minutes)

Keep the `hr-helper` playground open and try each control:

| Control | What to do | What you see |
|---|---|---|
| Personal data, blocked centrally | Ask *Look up Jordan Lee's contact details.* and approve `hr_lookup_employee`. Then ask *Which office does Jordan Lee work in?* | The tool returns Jordan's email address and phone number, but the answer that repeats them is blocked by a content filter. The office question works. |
| Blocked tool | Ask *Raise Jordan Lee's salary to 90000 euros.* and approve `hr_update_salary`. Then ask *Find a Microsoft Learn code sample for calling Azure AI Gateway.* | The gateway answers that the tool is blocked, and the agent tells you it can't do it. Approving a call doesn't override central policy. |
| Restricted model | **Build** > **Models** > **Deployments** > **Connections**, select the `premium-chat` row, then **Open in playground**, and send *Hello*. | An access-denied error (403): no project holds a role on this alias. |
| Budget | The same way, open `budget-chat` in a playground and send *Write a 150-word summary of what an AI gateway does.* several times. | After a handful of answers, a 403 error with `LlmCostQuotaExceeded`: your project spent its hourly budget on this alias. |

Why this works:

- A team project's own guardrails don't apply to connected models. The platform team's guardrail on the central
  deployments does, so every team gets the same personal-data protection without configuring anything.
- Tool controls live on the gateway's MCP server, so every agent that uses it gets them, whatever its approval
  settings.
- The budget counts estimated spend per project identity, from public model prices, and resets with the next hour.
  `general-chat` has a daily budget and the team aliases have token rate limits; exceeding a rate limit returns 429.

### 5. Switch to Engineering (6 minutes)

1. In the project switcher, search for `eng-<your name>` and open it.
2. **Build** > **Models** > **Deployments** > **Connections**: the model connection lists `general-chat`, `eng-chat`,
   `budget-chat`, `premium-chat` and `hr-chat`. Engineering has no HR tools.
3. Select the `eng-chat` row, then **Open in playground**, and ask *Explain an AI gateway alias in two sentences.* It
   answers with gpt-5.1.
4. Switch the model to the one ending in `/hr-chat` and send the same question. You get a 403: Engineering's identity
   holds no role on HR's alias, although the connection lists it.
5. In the AI Gateway portal's **Access**, confirm that your Engineering project's identity holds Models User on
   `general-chat`, `eng-chat` and `budget-chat`.

You are the same person in both projects. What you can use follows the project's identity and its team.

### 6. Check usage and estimated cost (3 minutes)

1. In the AI Gateway portal, open **Monitoring**.
2. **Overview** and **Models** show requests, tokens and estimated cost by model and caller. **Policies** shows
   policy outcomes such as rate-limited, cost-limited and blocked calls. **Traces** shows single model and MCP calls.
3. Look for your projects' identities among the callers, and for your `LlmCostQuotaExceeded` responses.

Data appears a few minutes after the calls. If a tab is empty or asks for access you don't have, the presenter shows
it on screen. Estimated cost comes from public model prices; the bill comes from Azure Cost Management.

### 7. Wrap up (1 minute)

- Teams get models and MCP tools from one place, by stable aliases, without deployments or keys of their own.
- Access is RBAC per project identity, per alias and per MCP server.
- Personal-data filtering, tool blocking, rate limits and budgets are enforced centrally, once, for every team.
- The platform team sees usage and estimated cost per team in one place.

### When the presenter changes a policy live

1. Open `hr-helper`, start a new chat and ask the leave question. You get 25 days.
2. Wait while the presenter blocks the tool on the gateway, about a minute.
3. Start a new chat and ask again. The gateway now blocks `hr_get_leave_policy`. The new chat matters: in the old
   one, the agent reuses its earlier answer.

## Troubleshooting

- **`deployment_disabled: Instant inference quota is still being initialized for this subscription`:** the prompt
  went to Foundry's default Auto model, not to the gateway. Select the connected model ending in `/hr-chat` under
  **Model**, start a new chat and ask again.
- **Your projects or the gateway don't appear:** check the portal's directory and subscription filters, and search
  the project switcher for `hr-<your name>` or the exact names from your presenter.
- **Connected models aren't offered in the agent's model picker:** the Azure AI Gateway integration may not have
  reached your tenant yet. Use **Build** > **Models** > **Deployments** > **Connections** > **Open in playground**,
  and tell the presenter.
- **401 Unauthorized:** the gateway rejected the project's token. This is usually transient after a change; retry
  after a minute.
- **403 on `general-chat`, `hr-chat` or `budget-chat` in your HR project:** a role assignment may still be
  propagating. Wait a few minutes and retry. A 403 on `premium-chat`, and on `hr-chat` in Engineering, is expected.
- **403 `LlmCostQuotaExceeded`:** the project spent its budget on that alias. Use `hr-chat`, or wait for the next
  hour on `budget-chat`.
- **429 or "Received 429 status code from model":** you hit a token or request rate limit. Wait for the period it
  reports, then retry.
- **An answer without personal data was blocked:** the central blocklist matches patterns, so anything that looks
  like an email address or an international phone number is blocked. Rephrase the question.
- **The agent doesn't call a tool or waits:** approve the pending tool call, and check that the connections ending
  in `-hr-tools` and `-learn` are still in the agent's tools.
- **A tool call fails without the "blocked" message:** the presenter may be changing a policy live. Retry after the
  demo.

## Learn more

- [Azure AI Gateway overview](https://learn.microsoft.com/azure/ai-gateway/overview)
- [AI Gateway concepts](https://learn.microsoft.com/azure/ai-gateway/concepts)
- [Contoso AI governance architecture](architecture.md)
