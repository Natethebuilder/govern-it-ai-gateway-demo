import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide from '../components/CxSlide.jsx'
import { Layer, Packet, Svg, Wire } from '../components/Diagram.jsx'
import { demo as c } from '../data/content.js'
import styles from './DemoSlide.module.css'

const ROW = 62
const RAIL = `M12 8 L12 ${c.items.length * ROW - 22}`

export default function DemoSlide({ index }) {
  return (
    <CxSlide index={index} tone="dark" section={c.section} sectionId="demo.section" className={styles.demo}>
      <div className={styles.intro}>
        <Editable as="p" id="demo.kicker" className="cx-kicker cx-in" style={{ '--i': 0 }}>
          {c.kicker}
        </Editable>
        <Editable as="h2" id="demo.title" className={`${styles.title} cx-in`} style={{ '--i': 1 }}>
          {c.title}
        </Editable>
        <Editable as="p" id="demo.lede" className={`${styles.lede} cx-in`} style={{ '--i': 2 }}>
          {c.lede}
        </Editable>
      </div>

      <Editable as="p" id="demo.next" className={`${styles.next} cx-fade`} style={{ '--i': 14 }} multiline>
        {c.next}
      </Editable>

      <Layer x={600} y={118} w={616} h={c.items.length * ROW}>
        <Svg w={616} h={c.items.length * ROW}>
          <Wire d={RAIL} tone="sky" i={3} className={styles.rail} />
        </Svg>
        <Packet d={RAIL} tone="sky" dur={4.2} delay={1.4} />
        <EditableList id="demo.items" items={c.items} keyOf={(item) => item.id} as="ol" itemAs="li" className={styles.list} itemClassName={styles.cell}>
          {(item, i) => (
            <div className={`${styles.row} cx-in`} style={{ '--i': 4 + i }}>
              <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
              <Editable id={`demo.items.${item.id}.title`} className={styles.itemTitle}>
                {item.title}
              </Editable>
              <Editable id={`demo.items.${item.id}.tag`} className={styles.tag}>
                {item.tag}
              </Editable>
            </div>
          )}
        </EditableList>
      </Layer>
    </CxSlide>
  )
}
