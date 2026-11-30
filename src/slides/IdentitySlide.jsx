import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Check } from '../components/Diagram.jsx'
import { identity as c } from '../data/content.js'
import styles from './IdentitySlide.module.css'

const ROW_HEAD = 268
const COL = 110
const ALIAS_COLS = 5

function Cell({ state, i }) {
  if (state === 'ok') {
    return (
      <span className={`${styles.ok} cx-pop`} style={{ '--i': i }}>
        <Check size={15} strokeWidth={2.4} />
      </span>
    )
  }
  if (state === 'deny') {
    return (
      <span className={`${styles.deny} cx-pop`} style={{ '--i': i }}>
        403
      </span>
    )
  }
  return <span className={`${styles.none} cx-fade`} style={{ '--i': i }} />
}

export default function IdentitySlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="identity.section">
      <Head id="identity" kicker={c.kicker} title={c.title} lede={c.lede} />

      <div className={styles.matrix}>
        <div className={`${styles.group} cx-fade`} style={{ left: ROW_HEAD, width: COL * ALIAS_COLS, '--i': 3 }}>
          <Editable id="identity.aliasesLabel">{c.aliasesLabel}</Editable>
        </div>
        <div
          className={`${styles.group} cx-fade`}
          style={{ left: ROW_HEAD + COL * ALIAS_COLS, width: COL * (c.columns.length - ALIAS_COLS), '--i': 3 }}
        >
          <Editable id="identity.toolsLabel">{c.toolsLabel}</Editable>
        </div>

        {c.columns.map((col, k) => (
          <span
            key={col}
            className={`${styles.col} ${col === 'gitlab' ? styles.colOptional : ''} cx-fade`}
            style={{ left: ROW_HEAD + COL * k, width: COL, '--i': 4 }}
          >
            {col}
            {col === 'gitlab' && <Editable id="identity.optional" className={styles.optional}>{c.optional}</Editable>}
          </span>
        ))}

        {c.rows.map((row, r) => (
          <div key={row.id} className={`${styles.row} cx-in`} style={{ top: 72 + r * 70, '--i': 5 + r }}>
            <div className={styles.rowHead}>
              <Editable as="p" id={`identity.rows.${row.id}.name`} className={styles.rowName}>
                {row.name}
              </Editable>
              <Editable as="p" id={`identity.rows.${row.id}.detail`} className={styles.rowDetail}>
                {row.detail}
              </Editable>
            </div>
            {row.cells.map((state, k) => (
              <span key={c.columns[k]} className={styles.cell} style={{ left: ROW_HEAD + COL * k, width: COL }}>
                <Cell state={state} i={7 + r * 3 + k * 0.5} />
              </span>
            ))}
          </div>
        ))}

        <div className={`${styles.legend} cx-fade`} style={{ '--i': 13 }}>
          <span>
            <span className={`${styles.ok} ${styles.mini}`}>
              <Check size={11} strokeWidth={2.6} />
            </span>
            <Editable id="identity.legend.ok">{c.legend.ok}</Editable>
          </span>
          <span>
            <span className={`${styles.deny} ${styles.mini}`}>403</span>
            <Editable id="identity.legend.deny">{c.legend.deny}</Editable>
          </span>
          <span>
            <span className={styles.none} />
            <Editable id="identity.legend.none">{c.legend.none}</Editable>
          </span>
          <Editable id="identity.keys" className={styles.keys}>
            {c.keys}
          </Editable>
        </div>
      </div>

      <EditableList id="identity.cards" items={c.cards} keyOf={(card) => card.id} className={styles.cards} itemClassName={styles.cardCell}>
        {(card, i) => (
          <article className={`${styles.card} cx-in`} style={{ '--i': 14 + i }}>
            <Editable as="h3" id={`identity.cards.${card.id}.title`} className={styles.cardTitle}>
              {card.title}
            </Editable>
            <Editable as="p" id={`identity.cards.${card.id}.text`} className={styles.cardText} multiline>
              {card.text}
            </Editable>
          </article>
        )}
      </EditableList>
    </CxSlide>
  )
}
