import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { requirements } from '../data/content.js'
import styles from './RequirementsSlide.module.css'

export default function RequirementsSlide({ index }) {
  return (
    <CxSlide index={index} section={requirements.section} sectionId="requirements.section">
      <Head id="requirements" kicker={requirements.kicker} title={requirements.title} />

      <div className={styles.table}>
        <div className={`${styles.headRow} cx-fade`} style={{ '--i': 2 }}>
          <span />
          <Editable id="requirements.head.requirement">{requirements.head.requirement}</Editable>
          <Editable id="requirements.head.design">{requirements.head.design}</Editable>
          <Editable id="requirements.head.today">{requirements.head.today}</Editable>
        </div>

        <EditableList
          id="requirements.items"
          items={requirements.items}
          keyOf={(item) => item.id}
          className={styles.rows}
          itemClassName={styles.rowCell}
        >
          {(item, i) => (
            <div className={`${styles.row} cx-in`} style={{ '--i': 3 + i }}>
              <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
              <Editable as="h3" id={`requirements.items.${item.id}.title`} className={styles.title}>
                {item.title}
              </Editable>
              <Editable as="p" id={`requirements.items.${item.id}.design`} className={styles.design} multiline>
                {item.design}
              </Editable>
              <div className={styles.today}>
                {item.live ? (
                  <span className="cx-chip cx-chip--live">
                    <span className="cx-dot cx-dot--ping" style={{ '--d': `${1.2 + i * 0.3}s` }} />
                    <Editable id="requirements.live">{requirements.live}</Editable>
                  </span>
                ) : (
                  <span className="cx-chip cx-chip--talk">
                    <Editable id="requirements.talk">{requirements.talk}</Editable>
                  </span>
                )}
                <Editable as="p" id={`requirements.items.${item.id}.today`} className={styles.todayText}>
                  {item.today}
                </Editable>
              </div>
            </div>
          )}
        </EditableList>
      </div>
    </CxSlide>
  )
}
