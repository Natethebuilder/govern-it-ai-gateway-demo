# Contoso AI governance: the deck

The slides for the first 25 minutes of the Contoso session (introductions and the architecture deep dive), ending
with the hand-off to the live demo and a closing questions slide. They follow
[`docs/demo-script.md`](https://github.com/Natethebuilder/govern-it-ai-gateway-demo/blob/main/docs/demo-script.md)
and use only what [`docs/architecture.md`](https://github.com/Natethebuilder/govern-it-ai-gateway-demo/blob/main/docs/architecture.md)
states, with Microsoft quotes verbatim.

**Live:** https://natethebuilder.github.io/govern-it-ai-gateway-demo/

| # | Slide | Script |
|---|---|---|
| 1 | One governed front door for AI at Contoso | 0:00 |
| 2 | Our hour together | 0:00–0:05 |
| 3 | Two lenses on one platform | 0:00–0:05 |
| 4 | Five requirements, mapped to the design | 0:05–0:07 |
| 5 | Four layers, from the AI Citadel blueprint | 0:07–0:09 |
| 6 | Hub and spoke on Azure AI Gateway | 0:09–0:13 |
| 7 | Teams call stable aliases | 0:09–0:13 |
| 8 | Contoso’s data doesn’t train the models | 0:13–0:17 |
| 9 | Abuse monitoring: automated first | 0:13–0:17 |
| 10 | Everything in the EU Data Zone | 0:17–0:19 |
| 11 | Teams hold no keys | 0:19–0:22 |
| 12 | People get a project. The project gets the gateway. | 0:19–0:22 |
| 13 | Spend, governed and observed in four places | 0:22–0:25 |
| 14 | From this demo to production | 0:22–0:25 |
| 15 | It lands inside your Sovereign Landing Zone | 0:22–0:25 |
| 16 | Now, live in Azure | 0:25 |
| 17 | Questions | 0:55–1:00 |

What to say on each slide, timed for rehearsal: the
[slide script](https://github.com/Natethebuilder/govern-it-ai-gateway-demo/blob/main/docs/slide-script.md).

## Present

- **Next and back:** arrow keys, Space, Page Up and Page Down, or a clicker.
- **Fullscreen:** the button in the bottom bar, which appears when you move the mouse.
- **Jump to a slide:** add `?slide=N` to the URL; the first slide is `0`.
- **Offline backup:** use **Export** in the bottom bar to save a PDF or PPTX, in case the network fails.

Animations play each time a slide opens. With reduced motion turned on in the operating system, and in exports,
every slide shows its final state.

## Edit

All text is in [`src/data/content.js`](src/data/content.js). Edit it on GitHub and commit to the `slides` branch;
the [workflow](.github/workflows/deploy.yml) rebuilds and publishes the site in about a minute.

To edit in the browser instead, run the deck locally and double-click any text:

```bash
npm ci
npm run dev
```

Edits are saved to `src/data/inline-edits.json`, which ships with the site, so what you rehearse is what's
published.

## How it's built

- [DECKIO](https://deckio.art) (`@deckio/deck-engine`), scaffolded with `npm create deckio`. Its Copilot skills
  and instructions are in `.github/`.
- A custom theme, [`src/themes/contoso.css`](src/themes/contoso.css), with its authoring rules in
  [`src/themes/contoso.descriptor.md`](src/themes/contoso.descriptor.md).
- A fixed 1280×720 stage ([`Stage.jsx`](src/components/Stage.jsx)) that scales to any screen.
- Diagram primitives in [`Diagram.jsx`](src/components/Diagram.jsx): wires that draw themselves in, and packets
  that travel along the same paths.
- Changes from the DECKIO scaffold:
  - `vite.config.js` reads `BASE_PATH` for GitHub Pages.
  - `App.jsx` ships inline edits to production.
  - `index.html` has the title and favicon.
- Geist and Geist Mono are bundled under the SIL Open Font License ([`OFL.txt`](src/themes/fonts/OFL.txt)).
