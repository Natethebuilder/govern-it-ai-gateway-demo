import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { lenses } from '../data/content.js'
import styles from './LensesSlide.module.css'

function RoleIcon({ kind }) {
  return (
    <svg className={styles.icon} width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {kind === 'shield' ? (
        <>
          <path d="M12 2.8l7.6 2.9v5.8c0 4.7-3.2 8.3-7.6 9.7-4.4-1.4-7.6-5-7.6-9.7V5.7L12 2.8z" />
          <path d="M8.6 12.1l2.4 2.4 4.6-5" />
        </>
      ) : (
        <>
          <path d="M12 3.2l8.6 4.6L12 12.4 3.4 7.8 12 3.2z" />
          <path d="M3.4 12l8.6 4.6 8.6-4.6" />
          <path d="M3.4 16.2l8.6 4.6 8.6-4.6" />
        </>
      )}
    </svg>
  )
}

export default function LensesSlide({ index }) {
  return (
    <CxSlide index={index} section={lenses.section} sectionId="lenses.section">
      <Head id="lenses" kicker={lenses.kicker} title={lenses.title} lede={lenses.lede} />

      <div className={styles.columns}>
        {lenses.roles.map((role, r) => (
          <section key={role.id} className={`${styles.card} cx-in`} style={{ '--i': 3 + r * 2 }}>
            <header className={styles.cardHead}>
              <div>
                <Editable as="p" id={`lenses.${role.id}.role`} className={styles.role}>
                  {role.role}
                </Editable>
                <Editable as="h3" id={`lenses.${role.id}.heading`} className={styles.heading}>
                  {role.heading}
                </Editable>
              </div>
              <RoleIcon kind={role.icon} />
            </header>
            <EditableList
              id={`lenses.${role.id}.items`}
              items={role.items}
              keyOf={(item) => item.id}
              as="ol"
              itemAs="li"
              className={styles.list}
              itemClassName={styles.item}
            >
              {(item, i) => (
                <div className={`${styles.row} cx-in`} style={{ '--i': 5 + r * 2 + i }}>
                  <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
                  <Editable id={`lenses.${role.id}.items.${item.id}`}>{item.text}</Editable>
                </div>
              )}
            </EditableList>
          </section>
        ))}
      </div>
    </CxSlide>
  )
}
