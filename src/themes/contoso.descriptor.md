# Theme Descriptor: Contoso

## Metadata

- **Theme id:** `./src/themes/contoso.css` (custom)
- **Primary slide authoring pattern:** fixed 1280×720 stage, via `CxSlide`
- **Compatible design systems:** `default`
- **Mood:** precise, editorial, architectural; for a CISO and a Head of Platform Engineering
- **Read this file when:** creating, editing, inspecting or validating any slide in this deck

## Slide personality

Calm paper slides (`#f4f3ef`) with near-black ink, and dark ink slides (`#0a1020`) for the cover, the demo hand-off and
questions. Geist for text, Geist Mono for identifiers (aliases, tool names, file paths) and small uppercase labels.
Every visual explains the architecture: diagrams, matrices and flows, not decoration. Colour carries meaning and is
used only for that:

| Colour | Token | Meaning |
|---|---|---|
| Cobalt | `--cx-blue` (`--cx-sky` on dark) | The Contoso platform hub and the gateway |
| Green | `--cx-green` | Allowed: a role is assigned, a call succeeds |
| Red | `--cx-red` | Refused by the gateway: 403, blocked |
| Amber | `--cx-amber` | Limits and estimates; the one external tool server |
| Violet | `--cx-violet` | Identity: managed identities |
| Dashed grey | `--cx-line-2` | Outside the EU Data Zone, optional or conditional |

## Exact JSX skeleton

Slides use `CxSlide` (which wraps the engine's `Slide`, the scaled stage and the footer) instead of
`content-frame content-gutter` and `BottomBar`. Position content in stage pixels (1280×720).

```jsx
import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { mySlide as c } from '../data/content.js'
import styles from './MySlide.module.css'

export default function MySlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="mySlide.section">
      <Head id="mySlide" kicker={c.kicker} title={c.title} lede={c.lede} />

      <EditableList id="mySlide.items" items={c.items} keyOf={(item) => item.id} className={styles.grid} itemClassName={styles.cell}>
        {(item, i) => (
          <article className={`${styles.card} cx-in`} style={{ '--i': 3 + i }}>
            <Editable as="h3" id={`mySlide.items.${item.id}.title`} className={styles.cardTitle}>
              {item.title}
            </Editable>
          </article>
        )}
      </EditableList>
    </CxSlide>
  )
}
```

- Put all copy in `src/data/content.js`, with a stable `id` on every list item.
- `tone="dark"` for cover-style slides; `footer={false}` only on the cover.
- The header ends at about y 160 with a one-line lede, or y 186 with two lines. Start the body below it and end it
  above y 650; the footer sits at y 682.

## Exact CSS skeleton

```css
.grid {
  position: absolute;
  left: 64px;
  top: 220px;
  width: 1152px;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 24px;
}

.cell {
  min-width: 0;
}

.card {
  padding: 20px 22px;
  border: 1px solid var(--cx-line);
  border-radius: 14px;
  background: var(--cx-card);
  box-shadow: var(--cx-shadow);
}
```

- Margins are 64px left and right; content is 1152px wide.
- In CSS modules, reach engine classes with `:global(.slide.active)`.
- Centre absolutely positioned nodes with the `translate` property, not `transform`, so entrance motion stays put.

## Token table

| Token | Use |
|---|---|
| `--cx-paper`, `--cx-ink` | Slide backgrounds (light, dark) |
| `--cx-card` | Cards and nodes |
| `--cx-text`, `--cx-muted`, `--cx-faint` | Text, secondary text, labels |
| `--cx-line`, `--cx-line-2` | Hairlines, stronger lines and dashed outlines |
| `--cx-blue`, `--cx-blue-2`, `--cx-sky` | Hub and gateway; tint; cobalt on dark |
| `--cx-green(-2)`, `--cx-red(-2)`, `--cx-amber(-2)`, `--cx-violet(-2)` | Allowed, refused, limits, identity (and tints) |
| `--font-family`, `--font-mono` | Geist, Geist Mono |
| `--cx-shadow`, `--cx-shadow-lift` | Card elevation |
| `--cx-ease` | Entrance easing |

## Decorative elements and components

| Element | How to use it |
|---|---|
| `Head` | Kicker, title and lede |
| `.cx-pill` (`--blue`, `--green`, `--red`, `--amber`, `--ghost`) | Identifiers and short tags |
| `.cx-chip` (`--live`, `--talk`), `.cx-dot--ping` | Status chips |
| `.cx-label` | Small uppercase mono labels |
| `Layer`, `Svg`, `Wire`, `Arrowhead`, `Packet` (`components/Diagram.jsx`) | Diagrams: wires draw in, packets travel along the same path |
| `Check`, `Cross`, `ArrowRight`, `keepIds()` | Icons; keep identifiers such as `hr-chat` on one line |
| `HubNetwork` | The architecture-at-a-glance graphic (cover and questions) |
| `Mark`, `Wordmark` (`components/Brand.jsx`) | The Contoso mark |

### Motion

Entrance classes run only on the active slide, staggered by `--i` (75ms steps): `.cx-in` (rise), `.cx-fade`,
`.cx-pop` (scale), `.cx-grow-x`, `.cx-grow-y`, `.cx-draw` (SVG paths with `pathLength="1"`). Packets loop while the
slide is on screen. Reduced motion and PDF/PPTX export show every element in its final state; keep that true for any
new animation (see the guards at the end of `contoso.css`).

## Anti-patterns

1. Emoji, stock icons, glowing orbs, glassmorphism or gradient text.
2. Colour without meaning, or a semantic colour used for something else.
3. Mono type for prose; use it for identifiers and labels only.
4. Text walls: more than about 60 words in one block, or a slide that runs past y 650.
5. Claims that aren't in `docs/architecture.md` on the main branch; Microsoft quotes must stay verbatim.
6. Figures on illustrative charts: the spend visuals are schematic on purpose.
7. Cost forecasts, ROI or AI credit amounts.
8. Animations without a final state for exports and reduced motion.

## Example slide direction

A strong Contoso slide states one idea in its title, then proves it with a precise visual: a diagram whose wires
follow the real request path, a matrix of real roles, or a verbatim Microsoft quote with its source.
