import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide from '../components/CxSlide.jsx'
import { Check } from '../components/Diagram.jsx'
import HubNetwork from '../components/HubNetwork.jsx'
import { closing as c, cover } from '../data/content.js'
import styles from './QuestionsSlide.module.css'

export default function QuestionsSlide({ index }) {
  return (
    <CxSlide index={index} tone="dark" section={c.section} sectionId="closing.section" className={styles.questions}>
      <div className={styles.text}>
        <Editable as="h2" id="closing.title" className={`${styles.title} cx-in`} style={{ '--i': 0 }}>
          {c.title}
        </Editable>
        <Editable as="p" id="closing.lede" className={`${styles.lede} cx-in`} style={{ '--i': 1 }}>
          {c.lede}
        </Editable>
        <EditableList id="closing.items" items={c.items} keyOf={(item) => item.id} as="ul" itemAs="li" className={styles.list} itemClassName={styles.cell}>
          {(item, i) => (
            <span className={`${styles.item} cx-in`} style={{ '--i': 3 + i }}>
              <span className={styles.check}>
                <Check size={13} strokeWidth={2.4} />
              </span>
              <Editable id={`closing.items.${item.id}`}>{item.text}</Editable>
            </span>
          )}
        </EditableList>
      </div>

      <HubNetwork x={620} y={30} zone={cover.zone} hub={cover.hub} external={cover.external} className={styles.net} />
    </CxSlide>
  )
}
