# Slide script: the first 25 minutes

What to say on each slide of the [deck](https://natethebuilder.github.io/govern-it-ai-gateway-demo/), from the
first word to the hand-off to the live demo. At 25:00, switch to the [demo script](demo-script.md#025045-live-demo).
Every claim comes from the [architecture](architecture.md), and Microsoft quotes are word for word.

## How to rehearse

- **Run a stopwatch from the first slide.** Times here are elapsed: 13:00 is 0:13 in the demo script.
- **Say the key line, even when you're short of time.** The rest of each slide's text fits its slot at about 130
  words a minute, with room to point and pause.
- **Cues are in italics.** Don't read the slides aloud: point at them, and say what they mean.
- **Animations replay each time a slide opens.** Let the slide settle before you point. To jump to a slide, add
  `?slide=N` to the deck's URL, where N is the slide number minus one.
- **If they interrupt,** answer in a sentence or two. If the demo shows it, say "you'll see that live in a few
  minutes"; otherwise, park it for questions at 55:00.

| By | Be on | If you're behind |
|---|---|---|
| 05:00 | 4. Five requirements | Close the round on slide 3: "Let's keep those in mind as we go." |
| 09:00 | 6. Hub and spoke | On 5, name the four layers and walk the request. |
| 13:00 | 8. No training | On 7, skip the table: show the swap and the catalog. |
| 17:00 | 10. EU Data Zone | On 9, point at the three lower panels instead of reading them. |
| 19:00 | 11. Identity | On 10, skip GitLab: it comes back at 45:00. |
| 22:00 | 13. Spend | On 12, say the two layers and skip the cards. |
| 25:00 | 16. Now, live in Azure | On 13 to 15, say only the key lines. |

## 1. One governed front door for AI at Contoso

**00:00–01:00 · 1 minute.** *On screen: the gateway at the centre of the EU Data Zone, teams on the left, models and
tools on the right, and one amber line leaving the circle.*

**Key line:** One governed front door for every team's AI, in the EU, with nothing used for training.

Thanks for making the time today. *(Introduce yourself: your name and role.)*

This hour is about one idea, and it's on this slide. Every Contoso team gets its AI models and tools through one
governed front door: Azure AI Gateway, here in the middle. Your teams call in from the left. The central models, and a
sample of your own systems, sit behind it on the right. All of it runs in the EU Data Zone, and none of your data is
used for training.

*(Point at the amber line.)* One line leaves the circle: an external tool. Keep an eye on it, because I'll switch it
off live.

## 2. Our hour together

**01:00–01:45 · 45 seconds.** *On screen: the five parts of the hour, with* Now *on introductions.*

**Key line:** Twenty minutes of architecture, twenty of live demo, then GitLab and Microsoft 365 Copilot.

Here's how I'd like to use the hour. First, five minutes on what matters most to each of you. Then twenty minutes of
architecture: your five requirements, mapped to the design. Twenty-five minutes in, I switch to Azure and show it all
running, end to end. At forty-five minutes: GitLab, with the pipeline and its MCP server, then Microsoft 365 Copilot
with Work IQ. We'll keep the last five minutes for questions, but please interrupt me at any point.

## 3. Two lenses on one platform

**01:45–05:00 · about 3 minutes, mostly theirs.** *On screen: the CISO's six concerns on the left, platform
engineering's six on the right.*

**Key line:** What matters most to each of you today? I'll weight the next twenty minutes to match.

Before I go on, I'd like to hear from you, because you'll each look at this from a different angle.

*(Point left.)* From security: no training on your data, everything in the EU, identities instead of keys, personal
data blocked centrally, audit, and what production adds.

*(Point right.)* From platform engineering: running AI as a platform. Hub and spoke, everything as code, a GitLab
pipeline, onboarding a team in one change, policies and telemetry, and spend per team.

So, what matters most to each of you today? I'll weight the next twenty minutes to match.

*(Listen, and note one or two priorities from each. Then reflect them back.)* So for you it's …, and for you it's ….
I'll make sure we spend time there.

| If they lead with | Spend longer on | Keep brisk |
|---|---|---|
| Data, residency and access | Slides 8 to 12 | Slides 7 and 13 |
| Operating model, pipeline and cost | Slides 6, 7, 13 and 15 | Slide 9 |

*The pipeline itself comes at 45:00, in the demo: promise it here rather than explaining it.*

## 4. Five requirements, mapped to the design

**05:00–07:00 · 2 minutes.** *On screen: five rows, each with a* Live *or* Talk track *chip.*

**Key line:** Five requirements, each with a moment today, and three of them live.

You gave us five requirements. Here's how the design meets each one, and how you'll see it today.

One: no training on Contoso data. The models are stateless, your prompts and completions aren't used to train or
improve them, and our own telemetry carries no payloads. That one's a talk track, in Microsoft's own words, because you
can't demo an absence.

Two: everything in the EU Data Zone. One EU region, Data Zone deployments, instant access off, and the one external
tool behind a switch. You'll see that live.

Three: control and spend tracking. Token and cost limits per team, Monitoring by caller and model, chargeback per team,
a budget and tags. Live, including a call refused because a team went over its spend limit.

Four: GitLab. A pipeline that validates and deploys all of this without a stored secret, and GitLab's own MCP server
behind the gateway, read-only. Live.

Five: Microsoft 365 Copilot. Work IQ grounds agents in Microsoft 365, and Foundry agents can publish into Copilot and
Teams. That's a talk track: why Foundry agents, and what you'd set up.

So every requirement has a moment today.

## 5. Four layers, from the AI Citadel blueprint

**07:00–09:00 · 2 minutes.** *On screen: four layers on the left; on the right, one request traced through them.*

**Key line:** The platform team owns the hub, teams build in projects with no models or keys, and the gateway
authorizes each project's identity.

The design follows a reference pattern from Azure AI Landing Zones, called the AI Citadel blueprint. It has four
layers.

At the top, the governance hub, owned by your platform team: the AI Gateway with its aliases, tools, policies and
access, plus the central models with one guardrail and a personal-data blocklist.

Second, agent operations. That's where your teams work: Contoso HR and Engineering projects, with agents, but no model
deployments of their own.

Third, agent management. Every project has its own managed identity, and the gateway authorizes that identity per
model alias and per tool.

Fourth, underneath everything, the security foundation: Entra ID, Azure RBAC, the guardrail and Azure Monitor. In
production, add Azure Policy, Defender for Cloud and Purview.

*(Point at the right-hand column.)* Here's one request through all four. An agent in the HR project calls hr-chat. It
signs in as its project's identity. The gateway checks that the identity holds a role on hr-chat, then checks the
limits. A central model answers, behind the guardrail. And Entra ID and RBAC check every hop.

## 6. Hub and spoke on Azure AI Gateway

**09:00–11:00 · 2 minutes.** *On screen: team projects on the left, the gateway in the middle, models and tools on
the right; requests travel from the projects through the gateway.*

**Key line:** Teams never call a model or a tool directly. They call the gateway, which forwards with its own
credentials.

Here's the same design as a picture. This is the heart of it.

On the left, the spokes: a project per team, each listing what it may call. HR has general-chat, hr-chat and
budget-chat, plus the HR tools and Microsoft Learn. Engineering has its own chat alias, Learn and GitLab. And notice
what they don't have: no model deployments and no keys.

In the middle, the hub, run by your platform team. Teams never call a model or a tool directly. Their projects call
aliases for models and MCP servers for tools, on the gateway, signed in as the project. The gateway applies the
policies: token limits, cost limits and rate limits. It checks access per alias and per tool. And it records requests,
tokens and estimated cost by caller.

On the right, the backends. The gateway calls the central models with its own managed identity, and the HR system with
a key that only the gateway holds. Telemetry goes to Application Insights, without payloads.

*(Point at the quote.)* Microsoft puts the principle in one line: "Configuring one relationship doesn't grant the other
permissions." Access to the gateway gives a team nothing on the models behind it.

## 7. Teams call stable aliases

**11:00–13:00 · 2 minutes.** *On screen: the alias table; top right, hr-chat switches to a newer model every few
seconds; below it, the catalog file.*

**Key line:** Teams call a stable name. The platform team decides the model behind it, who may call it, and the limit.

For platform engineering, the key idea is aliases. Teams don't call a model; they call a stable name. Your platform
team decides three things about each name: which model sits behind it, who may call it, and the limit per project.

general-chat is for every team, on gpt-5-mini, capped per minute and per day for each project. hr-chat is for HR only,
and eng-chat for Engineering only, on gpt-5.1. budget-chat has a deliberately tiny spend limit, so I can show you a
refusal later. And premium-chat, on gpt-5.4, is restricted: nobody may call it today. The dollar limits are the
gateway's estimates from public prices.

*(Point at the top-right card.)* The payoff is upgrades without touching agents. When a newer model ships, the platform
team moves hr-chat to it, and the HR agent keeps calling hr-chat.

*(Point at the catalog card.)* And one file drives all of it: catalog.json, with the models, aliases and limits, the
teams, the tools and the cost centres. The pipeline deploys it, and reruns converge, so onboarding a team is a single
change in code.

## 8. Contoso's data doesn't train the models

**13:00–15:00 · 2 minutes.** *On screen: Microsoft's list, with each NOT in red; three facts on the right.*

**Key line:** Your prompts and completions aren't available to other customers or to OpenAI, and aren't used to train
the models.

For security, the first requirement: your data doesn't train the models. I'll read Microsoft's own words, because the
wording matters.

*(Read slowly.)*

> Your prompts (inputs) and completions (outputs), your embeddings, and your training data:
>
> - are NOT available to other customers.
> - are NOT available to OpenAI or other providers of Models sold by Azure.
> - are NOT used by providers of Models sold by Azure to improve their models or services.
> - are NOT used to train any generative AI foundation models without your permission or instruction.

And the last line covers Microsoft itself:

> Customer Data, Prompts, and Completions are NOT used to improve Microsoft or third-party products or services
> without your explicit permission or instruction.

*(Point at the right-hand column.)* Three things back that up. "The models are stateless: no prompts or completions
are stored in the model." Where a feature does store data, like agent conversations, it's stored in the Foundry
resource in your own Azure tenant, in the same geography, encrypted, and you can delete it at any time. And our gateway
telemetry has payload capture off: it records who called what, never the prompts or the answers.

## 9. Abuse monitoring: automated first

**15:00–17:00 · 2 minutes.** *On screen: four stages, from classifiers to human review in the EEA; below,
what it means for Contoso's data, modified abuse monitoring, and Microsoft's change notice.*

**Key line:** Abuse monitoring is automated first. People look only when automation can't decide, and for EEA
deployments, those people are in the EEA.

The next question is usually: does anyone at Microsoft see our prompts? Here's how abuse monitoring works.

Classifiers check prompts and completions for harmful content, and a monitoring system looks for patterns of use that
suggest a Code of Conduct violation. Anything flagged goes to automated review by default, and Microsoft says content
in that review isn't stored. Only if automated review isn't confident enough, or isn't available, can a person look:
authorized Microsoft employees, on secure workstations, with just-in-time approval. For deployments in the European
Economic Area, those people are in the EEA.

*(Point at the blue panel.)* So for your data: it isn't available to other customers or to OpenAI, it isn't used for
training, agent conversations stay in your own Foundry resource and geography, and the abuse monitoring data store is
in your geography too.

*(Point at the middle panel.)* For highly sensitive data, customers who meet extra eligibility criteria can apply for
modified abuse monitoring: no data storage and no human review, though automated review may still run.

*(Point at the amber panel.)* One thing to plan for: Microsoft has announced that for models made available from
1 November 2026, modified abuse monitoring will no longer be available, from a date still to be announced, with at
least 30 days' notice per model. So apply early.

**If asked** "Can Microsoft staff see our prompts?": Only after automated review flags them and can't decide, and for
EEA deployments, only staff in the EEA. Modified abuse monitoring removes human review for approved customers.

## 10. Everything in the EU Data Zone

**17:00–19:00 · 2 minutes.** *On screen: the EU zone with everything that runs in it; outside, Microsoft Learn,
GitLab.com and Work IQ. After about eight seconds, a red block appears on Learn's line.*

**Key line:** Every resource in one EU region, models processed in EU member nations, and the one external tool
blocked centrally with one change.

Now residency. Everything inside the blue line runs in one EU region, Sweden Central by default. The deployment only
accepts the four EU regions where AI Gateway runs, and the templates reject any other.

The models use Data Zone Standard deployments. Microsoft's documentation says prompts and responses may then be
processed in that or any other EU member nation, and data at rest stays in your geography. We also turn off Foundry
instant access, because its Auto model can route globally.

GitLab sits wherever you host it. Self-managed in the EU, it's inside the line, here. Today's demo uses GitLab.com,
which is hosted in the US, so it sits outside. Work IQ isn't deployed in this design; I'll come to it at the end.

*(Wait for the red block on the amber line.)* And the one external tool, Microsoft Learn, is there on purpose. One
change on the gateway blocks it for every team, and I'll make that change live.

One open point, to be straight with you: the gateway resource is in the region, but Microsoft's public documentation
doesn't yet say where AI Gateway processes request data. I'm confirming that, and I'll come back to you.

**If asked** "Where exactly is our data processed?": The models in EU member nations; every resource in one EU region.
Outside: Microsoft Learn, which we can switch off; GitLab, wherever you host it; and Work IQ, which isn't deployed.

## 11. Teams hold no keys. Each project calls as its own identity.

**19:00–20:30 · 1½ minutes.** *On screen: the access matrix, with green ticks, red 403s and grey dashes; three cards
underneath.*

**Key line:** No keys anywhere. Each project's identity holds roles on single aliases and tools, and seeing a model
isn't permission to call it.

Identity. There are no keys anywhere in this design: key-based authentication is off on Foundry, Log Analytics and
Application Insights.

Each team project calls the gateway as its own managed identity, and that identity holds a role on single aliases and
single tools. *(Run along the HR row.)* HR can call general-chat, hr-chat and budget-chat, plus hr-tools and Learn.

*(Point at the red cells.)* Now the red cells. premium-chat shows up in both teams' connections, and Engineering can
also see hr-chat. But they hold no role on them, so the gateway answers 403. Seeing a model isn't permission to call
it, and you'll see that 403 live.

*(Point at the cards.)* People get Reader to look around, and Foundry User on their own projects, nothing more. The
gateway has its own identity, with access to the central models only. And only the platform team holds admin roles;
its pipeline signs in without a secret.

## 12. People get a project. The project gets the gateway.

**20:30–22:00 · 1½ minutes.** *On screen: a person, their project and the gateway, joined by green lines; a red line
underneath shows the person has no route of their own. Three cards below.*

**Key line:** People get a project. The project's identity, not the person, holds the team's access.

So what does that mean for an actual person in HR? Two layers.

*(Follow the green line.)* The person gets a project: Foundry User on HR's project, through their team's Entra group.
The project gets the gateway: its identity holds HR's roles. *(Point at the red line.)* The person holds no gateway role
and no key, so they can't go around their project.

*(Point at the cards.)* In practice, someone in HR opens the HR project and builds, tests and runs agents on HR's
models and tools. They can't deploy a model, add a connection, see a key, or open another project's agents. Engineering
is the same, with its own models, and GitLab read-only until the platform team unblocks branch creation. The platform
team changes aliases, limits, tools and access, and in production only through the pipeline.

People who only use agents get a narrower role, Foundry Agent Consumer: they use agents and build nothing.

**If asked** "Can a team go around the gateway?": Not for models: there's nothing to deploy and no key. An agent could
call a public tool server by its URL, so production adds the approved-tools Azure Policy, in preview, and outbound
network isolation. [Details](architecture.md#can-a-team-go-around-the-gateway).

## 13. Spend, governed and observed in four places

**22:00–23:00 · 1 minute.** *On screen: four cards, left to right: limit, observe, attribute, bill.*

**Key line:** Limits on the gateway, estimates in Monitoring, chargeback per team, and the actual bill in Cost
Management.

Spend is governed and observed in four places. One, limit: token and cost limits per project, on each alias. Over a
token limit, a team gets a 429; over its cost limit, a 403. Two, observe: the gateway's Monitoring shows requests,
tokens and estimated cost by model and caller. Three, attribute: one query over the gateway's telemetry splits calls
and tokens by team, project, cost centre and alias. That's your chargeback. Four, bill: Cost Management has the actual
cost, with budget alerts and team tags.

*(Point at the quote.)* One precision: the gateway's numbers are estimates. In Microsoft's words: "Estimated
model-spend controls help govern usage; provider billing remains the source for actual charges."

## 14. From this demo to production

**23:00–23:45 · 45 seconds.** *On screen: six cards; underneath, what's generally available and what's in preview.*

**Key line:** The core is generally available. Production adds policy, private networking, your own keys and tighter
identity.

What production adds. Azure Policy for EU regions, Data Zone deployments, approved models, and agents limited to the
gateway's tools. Private endpoints instead of public access. Defender for Cloud and Purview. Customer-managed keys.
Conditional Access and Privileged Identity Management for your administrators. And a spoke account per team, with
changes only through the pipeline.

*(Point at the bottom rows.)* The core is generally available: the gateway, the models with their guardrails, GitLab's
MCP server and the Work IQ endpoint. The amber items are in preview or rolling out.

## 15. It lands inside your Sovereign Landing Zone, not beside it.

**23:45–25:00 · 1¼ minutes.** *On screen: your management groups, with the AI hub in Corp and a dashed line to the
network hub; on the right, the landing zone's control levels.*

**Key line:** It lands inside your Sovereign Landing Zone: the AI hub in Corp, with your residency and encryption
levels as they are.

Finally, this lands inside your Sovereign Landing Zone, not beside it.

*(Point at the tree.)* The AI hub is a platform-team service in a Corp landing zone. Each team's spoke gets its own
landing zone. Traffic goes through your existing network hub, with its firewall, private DNS and ExpressRoute. And a
pilot like today's sits in Sandbox.

*(Point down the controls.)* Level 1, data residency, applies as it is. We add Data Zone deployments because region
rules alone don't govern where prompts are processed. Level 2, your own keys, applies per Foundry account. Level 3,
confidential computing, doesn't cover these AI services, which is why this belongs in Corp, not Confidential Corp. And
Corp's guardrails deny public endpoints, so production uses private endpoints.

Microsoft's advice for production is simple: "treat isolation as the default."

**If asked** "Why are both teams in one spoke account today?": It's a demo shortcut, so that it deploys quickly. In
production, each team or major workload gets its own spoke account.

## 16. Now, live in Azure

**25:00 · a few seconds.** *On screen: the seven demo moments, each tagged with its requirement.*

That's the design. Now let me show you it running in Azure: seven moments, each tied to one of your requirements, and
then GitLab and Microsoft 365 Copilot.

*(Switch to the Azure portal tab.)* Continue with the demo script:
[1. EU Data Zone proof](demo-script.md#1-eu-data-zone-proof-025028).

## After the demo: 17. Questions

**55:00.** Come back to the deck for the last slide: it recaps the five requirements while you take questions. The demo
script's [questions table](demo-script.md#055100-questions) has answers to the likely ones.
