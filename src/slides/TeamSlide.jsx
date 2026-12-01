import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Arrowhead, Cross, Layer, Packet, Svg, Wire, keepIds } from '../components/Diagram.jsx'
import { team as c } from '../data/content.js'
import styles from './TeamSlide.module.css'

/* Flow layer coordinates: nodes sit on y 6–70 (centre 38); the refused route runs along y 104. */
const TO_PROJECT = 'M232 38 L404 38'
const TO_GATEWAY = 'M708 38 L878 38'
const NO_ROUTE = 'M116 70 L116 104 L1015 104 L1015 71'

function Node({ id, node, x, w, tone = '', i }) {
  return (
    <div className={`${styles.node} ${tone} cx-in`} style={{ left: x, width: w, '--i': i }}>
      <Editable as="p" id={`team.flow.${id}.name`} className={styles.nodeName}>
        {node.name}
      </Editable>
      <Editable as="p" id={`team.flow.${id}.detail`} className={styles.nodeDetail}>
        {node.detail}
      </Editable>
    </div>
  )
}

export default function TeamSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="team.section">
      <Head id="team" kicker={c.kicker} title={c.title} lede={c.lede} />

      <Layer x={64} y={206} w={1152} h={124}>
        <Svg w={1152} h={124}>
          <Wire d={TO_PROJECT} tone="green" i={5} />
          <Wire d={TO_GATEWAY} tone="green" i={7} />
          <Wire d={NO_ROUTE} tone="red" dashed i={9} />
          <Arrowhead x={403} y={38} tone="green" i={6} />
          <Arrowhead x={877} y={38} tone="green" i={8} />
          <Arrowhead x={1015} y={72} angle={-90} tone="red" i={10} />
        </Svg>
        <Packet d="M232 38 L878 38" tone="green" dur={3.2} delay={1.3} />

        <Node id="person" node={c.flow.person} x={0} w={232} i={4} />
        <Node id="project" node={c.flow.project} x={404} w={304} tone={styles.identity} i={6} />
        <Node id="gateway" node={c.flow.gateway} x={878} w={274} tone={styles.gateway} i={8} />

        <Editable as="span" id="team.flow.personRole" className={`${styles.wireLabel} cx-fade`} style={{ left: 318, '--i': 7 }}>
          {c.flow.personRole}
        </Editable>
        <Editable as="span" id="team.flow.projectRole" className={`${styles.wireLabel} cx-fade`} style={{ left: 793, '--i': 9 }}>
          {c.flow.projectRole}
        </Editable>

        <span className={`${styles.block} cx-pop`} style={{ left: 566, top: 104, '--i': 11 }} aria-hidden="true">
          <Cross size={11} strokeWidth={2.8} />
        </span>
        <Editable as="span" id="team.flow.noRole" className={`${styles.blockLabel} cx-fade`} style={{ '--i': 11 }}>
          {c.flow.noRole}
        </Editable>
      </Layer>

      <EditableList id="team.people" items={c.people} keyOf={(person) => person.id} className={styles.cards} itemClassName={styles.cell}>
        {(person, i) => (
          <article className={`${styles.card} ${person.id === 'platform' ? styles.platform : ''} cx-in`} style={{ '--i': 12 + i }}>
            <Editable as="h3" id={`team.people.${person.id}.title`} className={styles.cardTitle}>
              {person.title}
            </Editable>
            <dl className={styles.rows}>
              {person.rows.map((row) => (
                <div key={row.id} className={styles.row}>
                  <Editable as="dt" id={`team.people.${person.id}.${row.id}.label`} className={styles.rowLabel}>
                    {row.label}
                  </Editable>
                  <Editable as="dd" id={`team.people.${person.id}.${row.id}.text`} className={styles.rowText}>
                    {keepIds(row.text)}
                  </Editable>
                </div>
              ))}
            </dl>
          </article>
        )}
      </EditableList>

      <div className={`${styles.strip} cx-fade`} style={{ '--i': 15 }}>
        <p>
          <Editable id="team.consumerLabel" className="cx-label">
            {c.consumerLabel}
          </Editable>
          <Editable id="team.consumer" className={styles.stripText}>
            {c.consumer}
          </Editable>
        </p>
        <p>
          <Editable id="team.aroundLabel" className="cx-label">
            {c.aroundLabel}
          </Editable>
          <Editable id="team.around" className={styles.stripText}>
            {c.around}
          </Editable>
        </p>
      </div>
    </CxSlide>
  )
}
