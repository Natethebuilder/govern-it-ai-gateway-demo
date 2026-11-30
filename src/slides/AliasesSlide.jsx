import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Cross, Layer, Packet, Svg, Wire, keepIds } from '../components/Diagram.jsx'
import { aliases as c } from '../data/content.js'
import styles from './AliasesSlide.module.css'

const TO_ALIAS = 'M132 120 L168 120'
const TO_A = 'M250 120 C267 120 267 90 284 90'
const TO_B = 'M250 120 C267 120 267 150 284 150'

export default function AliasesSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="aliases.section">
      <Head id="aliases" kicker={c.kicker} title={c.title} lede={c.lede} />

      <div className={styles.table}>
        <div className={`${styles.headRow} cx-fade`} style={{ '--i': 3 }}>
          <Editable id="aliases.head.alias">{c.head.alias}</Editable>
          <Editable id="aliases.head.model">{c.head.model}</Editable>
          <Editable id="aliases.head.who">{c.head.who}</Editable>
          <Editable id="aliases.head.limit">{c.head.limit}</Editable>
        </div>
        <EditableList id="aliases.items" items={c.items} keyOf={(item) => item.id} className={styles.rows} itemClassName={styles.rowCell}>
          {(item, i) => (
            <div className={`${styles.row} ${item.restricted ? styles.restricted : ''} cx-in`} style={{ '--i': 4 + i }}>
              <span className={`cx-pill ${item.restricted ? 'cx-pill--red' : 'cx-pill--blue'} ${styles.alias}`}>
                <Editable id={`aliases.items.${item.id}.alias`}>{item.alias}</Editable>
              </span>
              <Editable id={`aliases.items.${item.id}.model`} className={styles.model}>
                {item.model}
              </Editable>
              <span className={styles.who}>
                {item.restricted && <Cross size={13} strokeWidth={2.2} />}
                <Editable id={`aliases.items.${item.id}.who`}>{item.who}</Editable>
              </span>
              <span className={styles.limit}>
                {item.limit && <Editable id={`aliases.items.${item.id}.limit`}>{item.limit}</Editable>}
                {item.spend && (
                  <Editable id={`aliases.items.${item.id}.spend`} className={styles.spend}>
                    {item.spend}
                  </Editable>
                )}
              </span>
            </div>
          )}
        </EditableList>
        <Editable as="p" id="aliases.estimate" className={`${styles.estimate} cx-fade`} style={{ '--i': 10 }}>
          {c.estimate}
        </Editable>
      </div>

      <article className={`${styles.swap} cx-in`} style={{ '--i': 6 }}>
        <Editable as="h3" id="aliases.swap.title" className={styles.cardTitle}>
          {c.swap.title}
        </Editable>
        <Layer x={0} y={0} w={416} h={252}>
          <Svg w={416} h={252}>
            <Wire d={TO_ALIAS} tone="blue" i={8} />
            <path d={TO_A} className={`cx-wire cx-wire--blue ${styles.wireA}`} />
            <path d={TO_B} className={`cx-wire cx-wire--blue ${styles.wireB}`} />
          </Svg>
          <Packet d={TO_ALIAS} dur={1.4} delay={1.2} />
          <div className={`${styles.agent} cx-pop`} style={{ '--i': 7 }}>
            <Editable id="aliases.swap.agent" className="cx-mono">
              {c.swap.agent}
            </Editable>
            <Editable id="aliases.swap.agentDetail" className={styles.agentDetail}>
              {c.swap.agentDetail}
            </Editable>
          </div>
          <span className={`cx-pill cx-pill--blue ${styles.aliasNode} cx-pop`} style={{ '--i': 8 }}>
            <Editable id="aliases.swap.alias">{c.swap.alias}</Editable>
          </span>
          <span className={`${styles.modelNode} ${styles.modelA} cx-pop`} style={{ '--i': 9 }}>
            <span className={styles.ring} />
            <Editable id="aliases.swap.from">{c.swap.from}</Editable>
          </span>
          <span className={`${styles.modelNode} ${styles.modelB} cx-pop`} style={{ '--i': 10 }}>
            <span className={styles.ring} />
            <Editable id="aliases.swap.to">{c.swap.to}</Editable>
          </span>
        </Layer>
        <Editable as="p" id="aliases.swap.caption" className={styles.caption}>
          {keepIds(c.swap.caption)}
        </Editable>
      </article>

      <article className={`${styles.catalog} cx-in`} style={{ '--i': 9 }}>
        <p className={styles.file}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
            <path d="M4 1.8h5.2L12.5 5v9.2H4z M9 1.8V5.3h3.4" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          </svg>
          <Editable id="aliases.catalog.file">{c.catalog.file}</Editable>
        </p>
        <Editable as="p" id="aliases.catalog.text" className={styles.catalogText} multiline>
          {c.catalog.text}
        </Editable>
      </article>
    </CxSlide>
  )
}
