import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { training as c } from '../data/content.js'
import styles from './TrainingSlide.module.css'

/* Microsoft's wording, verbatim, with each NOT set in bold. Not editable. */
function Verbatim({ text }) {
  const [before, after] = text.split('NOT')
  return (
    <>
      {before}
      <strong className={styles.not}>NOT</strong>
      {after}
    </>
  )
}

export default function TrainingSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="training.section">
      <Head id="training" kicker={c.kicker} title={c.title} />

      <figure className={`${styles.quote} cx-in`} style={{ '--i': 2 }}>
        <blockquote>
          <p className={styles.intro}>{c.quoteIntro}</p>
          <ul className={styles.list}>
            {c.quote.map((line, i) => (
              <li key={line.id} className={`${styles.line} cx-in`} style={{ '--i': 4 + i }}>
                <span className={styles.bullet} aria-hidden="true" />
                <span>
                  <Verbatim text={line.text} />
                </span>
              </li>
            ))}
          </ul>
        </blockquote>
        <figcaption className={styles.source}>{c.source}</figcaption>
      </figure>

      <EditableList id="training.facts" items={c.facts} keyOf={(f) => f.id} as="ol" itemAs="li" className={styles.facts} itemClassName={styles.factCell}>
        {(fact, i) => (
          <div className={`${styles.fact} cx-in`} style={{ '--i': 9 + i }}>
            <span className={styles.num}>{String(i + 1).padStart(2, '0')}</span>
            <div>
              <Editable as="h3" id={`training.facts.${fact.id}.title`} className={styles.factTitle}>
                {fact.title}
              </Editable>
              <Editable as="p" id={`training.facts.${fact.id}.text`} className={styles.factText} multiline>
                {fact.text}
              </Editable>
            </div>
          </div>
        )}
      </EditableList>
    </CxSlide>
  )
}
