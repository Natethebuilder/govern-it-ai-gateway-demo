import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Layer, Svg, Wire } from '../components/Diagram.jsx'
import { agenda } from '../data/content.js'
import styles from './AgendaSlide.module.css'

/*
 * A 60-minute timeline drawn to scale, with a card per segment below it.
 * Curved leaders join each segment of the bar to its card.
 */
const W = 1152
const GAP = 6
const TOTAL = agenda.items.reduce((sum, item) => sum + item.minutes, 0)
const PER_MINUTE = (W - GAP * (agenda.items.length - 1)) / TOTAL
const CARD_W = 216
const CARD_GAP = (W - CARD_W * agenda.items.length) / (agenda.items.length - 1)
const BAR_Y = 34
const CARD_Y = 112

const segments = agenda.items.reduce((acc, item, i) => {
  const x = i === 0 ? 0 : acc[i - 1].x + acc[i - 1].w + GAP
  acc.push({ ...item, x, w: item.minutes * PER_MINUTE })
  return acc
}, [])

const leader = (seg, i) => {
  const from = seg.x + seg.w / 2
  const to = i * (CARD_W + CARD_GAP) + CARD_W / 2
  return `M${from} ${BAR_Y + 14} C${from} ${BAR_Y + 46} ${to} ${CARD_Y - 40} ${to} ${CARD_Y - 6}`
}

export default function AgendaSlide({ index }) {
  return (
    <CxSlide index={index} section={agenda.section} sectionId="agenda.section">
      <Head id="agenda" kicker={agenda.kicker} title={agenda.title} lede={agenda.lede} />

      <Layer x={64} y={250} w={W} h={420}>
        <Svg w={W} h={CARD_Y}>
          {segments.map((seg, i) => (
            <Wire key={seg.id} d={leader(seg, i)} tone={i === 0 ? 'blue' : undefined} i={8 + i} />
          ))}
        </Svg>

        {segments.map((seg, i) => (
          <span key={`t-${seg.id}`} className={`${styles.tick} cx-fade`} style={{ left: seg.x, '--i': 3 + i }}>
            {seg.start}
          </span>
        ))}
        <span className={`${styles.tick} ${styles.tickEnd} cx-fade`} style={{ right: 0, '--i': 8 }}>
          {agenda.end}
        </span>

        {segments.map((seg, i) => (
          <span
            key={`s-${seg.id}`}
            className={`${styles.segment} ${i === 0 ? styles.current : ''} cx-grow-x`}
            style={{ left: seg.x, width: seg.w, top: BAR_Y, '--i': 3 + i }}
          />
        ))}

        <EditableList
          id="agenda.items"
          items={agenda.items}
          keyOf={(item) => item.id}
          className={styles.cards}
          itemClassName={styles.cardCell}
          style={{ top: CARD_Y }}
        >
          {(item, i) => (
            <article className={`${styles.card} ${item.id === 'intro' ? styles.cardNow : ''} cx-in`} style={{ '--i': 9 + i }}>
              <p className={styles.minutes}>
                <span>{String(item.minutes).padStart(2, '0')}</span> min
              </p>
              <Editable as="h3" id={`agenda.items.${item.id}.title`} className={styles.cardTitle}>
                {item.title}
              </Editable>
              <Editable as="p" id={`agenda.items.${item.id}.text`} className={styles.cardText}>
                {item.text}
              </Editable>
              {item.id === 'intro' && (
                <Editable as="span" id="agenda.now" className={`cx-chip ${styles.now}`}>
                  {agenda.now}
                </Editable>
              )}
            </article>
          )}
        </EditableList>
      </Layer>
    </CxSlide>
  )
}
