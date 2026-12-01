import { Editable } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Arrowhead, Layer, Packet, Svg, Wire } from '../components/Diagram.jsx'
import { abuse as c } from '../data/content.js'
import styles from './AbuseSlide.module.css'

const CARD_W = 252
const STEP = 300
const MID = 76
const xs = c.stages.map((_, i) => i * STEP)

export default function AbuseSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="abuse.section">
      <Head id="abuse" kicker={c.kicker} title={c.title} lede={c.lede} />

      <Layer x={64} y={222} w={1152} h={214}>
        <Svg w={1152} h={214}>
          {xs.slice(1).map((x, i) => (
            <g key={x}>
              <Wire d={`M${x - (STEP - CARD_W) + 4} ${MID} L${x - 4} ${MID}`} tone={i === 2 ? 'muted' : 'blue'} dashed={i === 2} i={7 + i} />
              <Arrowhead x={x - 4} y={MID} tone={i === 2 ? 'muted' : 'blue'} i={8 + i} />
            </g>
          ))}
        </Svg>
        <Packet d={`M${CARD_W / 2} ${MID} L${xs[2] + CARD_W / 2} ${MID}`} dur={2.6} delay={1.4} />
        <Packet d={`M${CARD_W / 2} ${MID} L${xs[3] + CARD_W / 2} ${MID}`} tone="muted" dur={4.4} delay={3.2} />

        {c.stages.map((stage, i) => (
          <article
            key={stage.id}
            className={`${styles.stage} ${stage.badge ? styles.human : ''} cx-in`}
            style={{ left: xs[i], width: CARD_W, '--i': 3 + i }}
          >
            <span className={styles.num}>{stage.n}</span>
            {stage.badge && (
              <Editable id={`abuse.stages.${stage.id}.badge`} className={`cx-pill cx-pill--blue ${styles.badge}`}>
                {stage.badge}
              </Editable>
            )}
            <Editable as="h3" id={`abuse.stages.${stage.id}.title`} className={styles.stageTitle}>
              {stage.title}
            </Editable>
            <Editable as="p" id={`abuse.stages.${stage.id}.text`} className={styles.stageText} multiline>
              {stage.text}
            </Editable>
          </article>
        ))}

      </Layer>

      <article className={`${styles.panel} ${styles.data} cx-in`} style={{ left: 64, '--i': 10 }}>
        <Editable as="h3" id="abuse.data.title" className={styles.panelTitle}>
          {c.data.title}
        </Editable>
        <ul className={styles.checks}>
          {c.data.items.map((item, i) => (
            <li key={item.id}>
              <span className={`${styles.check} cx-pop`} style={{ '--i': 12 + i }} aria-hidden="true">
                <svg width="11" height="11" viewBox="0 0 16 16">
                  <path d="M3 8.5l3.2 3.2L13 5" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <Editable id={`abuse.data.items.${item.id}`} multiline>
                {item.text}
              </Editable>
            </li>
          ))}
        </ul>
      </article>
      <article className={`${styles.panel} cx-in`} style={{ left: 456, '--i': 11 }}>
        <Editable as="h3" id="abuse.modified.title" className={styles.panelTitle}>
          {c.modified.title}
        </Editable>
        <Editable as="p" id="abuse.modified.text" className={styles.panelText} multiline>
          {c.modified.text}
        </Editable>
      </article>
      <article className={`${styles.panel} ${styles.notice} cx-in`} style={{ left: 848, '--i': 12 }}>
        <Editable as="h3" id="abuse.notice.title" className={styles.panelTitle}>
          {c.notice.title}
        </Editable>
        <Editable as="p" id="abuse.notice.quote" className={styles.noticeQuote} multiline>
          {c.notice.quote}
        </Editable>
        <Editable as="p" id="abuse.notice.text" className={styles.panelText} multiline>
          {c.notice.text}
        </Editable>
      </article>
    </CxSlide>
  )
}
