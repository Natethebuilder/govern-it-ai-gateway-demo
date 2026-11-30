import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { hardening as c } from '../data/content.js'
import styles from './HardeningSlide.module.css'

export default function HardeningSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="hardening.section">
      <Head id="hardening" kicker={c.kicker} title={c.title} />

      <EditableList id="hardening.items" items={c.items} keyOf={(item) => item.id} className={styles.grid} itemClassName={styles.cell}>
        {(item, i) => (
          <article className={`${styles.card} cx-in`} style={{ '--i': 2 + i }}>
            <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
            <Editable as="h3" id={`hardening.items.${item.id}.title`} className={styles.cardTitle}>
              {item.title}
            </Editable>
            <Editable as="p" id={`hardening.items.${item.id}.text`} className={styles.cardText} multiline>
              {item.text}
            </Editable>
          </article>
        )}
      </EditableList>

      <div className={`${styles.status} cx-fade`} style={{ '--i': 9 }}>
        <div className={styles.statusRow}>
          <Editable id="hardening.gaLabel" className={`cx-label ${styles.statusLabel}`}>
            {c.gaLabel}
          </Editable>
          <EditableList id="hardening.ga" items={c.ga} keyOf={(item) => item.id} className={styles.pills}>
            {(item) => (
              <Editable id={`hardening.ga.${item.id}`} className="cx-pill cx-pill--green">
                {item.text}
              </Editable>
            )}
          </EditableList>
        </div>
        <div className={styles.statusRow}>
          <Editable id="hardening.previewLabel" className={`cx-label ${styles.statusLabel}`}>
            {c.previewLabel}
          </Editable>
          <EditableList id="hardening.preview" items={c.preview} keyOf={(item) => item.id} className={styles.pills}>
            {(item) => (
              <Editable id={`hardening.preview.${item.id}`} className="cx-pill cx-pill--amber">
                {item.text}
              </Editable>
            )}
          </EditableList>
        </div>
      </div>
    </CxSlide>
  )
}
