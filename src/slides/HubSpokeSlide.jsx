import { Editable } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Arrowhead, Layer, Packet, Svg, Wire } from '../components/Diagram.jsx'
import { Mark } from '../components/Brand.jsx'
import { hubSpoke as c } from '../data/content.js'
import styles from './HubSpokeSlide.module.css'

/* Layer coordinates: spokes 0–272, hub 380–772, backends 880–1152. */
const HR_OUT = 'M272 112 C326 112 326 150 380 150'
const ENG_OUT = 'M272 308 C326 308 326 270 380 270'
const TO_FOUNDRY = 'M772 107 L880 107'
const TO_TOOLS = 'M772 249 L880 249'
const TO_TELEMETRY = 'M772 352 L880 352'

const TOOL_NAMES = new Set(c.gateway.tools)

function Pills({ id, names }) {
  return (
    <div className={styles.pills}>
      {names.map((name) => (
        <span key={name} className={`cx-pill ${TOOL_NAMES.has(name) ? styles.tool : 'cx-pill--blue'} ${name === 'gitlab' ? 'cx-pill--ghost' : ''}`}>
          <Editable id={`${id}.${name}`}>{name}</Editable>
        </span>
      ))}
    </div>
  )
}

function Spoke({ id, spoke, y, i }) {
  return (
    <article className={`${styles.card} ${styles.spoke} cx-in`} style={{ top: y, '--i': i }}>
      <Editable as="h3" id={`hubSpoke.${id}.name`} className={styles.cardTitle}>
        {spoke.name}
      </Editable>
      <Pills id={`hubSpoke.${id}.calls`} names={[...spoke.aliases, ...spoke.tools]} />
    </article>
  )
}

export default function HubSpokeSlide({ index }) {
  const g = c.gateway
  return (
    <CxSlide index={index} section={c.section} sectionId="hubSpoke.section">
      <Head id="hubSpoke" kicker={c.kicker} title={c.title} lede={c.lede} />

      <Layer x={64} y={208} w={1152} h={430}>
        <Editable as="p" id="hubSpoke.spokes" className={`cx-label ${styles.group} cx-fade`} style={{ left: 0, '--i': 3 }}>
          {c.spokes}
        </Editable>
        <Editable as="p" id="hubSpoke.hub" className={`cx-label ${styles.group} ${styles.groupHub} cx-fade`} style={{ left: 380, '--i': 3 }}>
          {c.hub}
        </Editable>
        <Editable as="p" id="hubSpoke.backends" className={`cx-label ${styles.group} cx-fade`} style={{ left: 880, '--i': 3 }}>
          {c.backends}
        </Editable>

        <Svg w={1152} h={430}>
          <Wire d={HR_OUT} tone="blue" i={8} />
          <Wire d={ENG_OUT} tone="blue" i={9} />
          <Wire d={TO_FOUNDRY} tone="blue" i={11} />
          <Wire d={TO_TOOLS} tone="blue" i={12} />
          <Wire d={TO_TELEMETRY} dashed tone="muted" i={13} />
          <Arrowhead x={379} y={150} tone="blue" i={9} />
          <Arrowhead x={379} y={270} tone="blue" i={10} />
          <Arrowhead x={879} y={107} tone="blue" i={12} />
          <Arrowhead x={879} y={249} tone="blue" i={13} />
          <Arrowhead x={879} y={352} tone="muted" i={14} />
        </Svg>

        <Editable className={`${styles.wireLabel} cx-fade`} id="hubSpoke.wires.identity" style={{ left: 326, top: 84, '--i': 10 }}>
          {c.wires.identity}
        </Editable>
        <Editable className={`${styles.wireLabel} cx-fade`} id="hubSpoke.wires.identity2" style={{ left: 326, top: 318, '--i': 10 }}>
          {c.wires.identity}
        </Editable>
        <Editable className={`${styles.wireLabel} cx-fade`} id="hubSpoke.wires.managed" style={{ left: 826, top: 86, '--i': 12 }}>
          {c.wires.managed}
        </Editable>
        <Editable className={`${styles.wireLabel} cx-fade`} id="hubSpoke.wires.key" style={{ left: 826, top: 228, '--i': 13 }}>
          {c.wires.key}
        </Editable>
        <Editable className={`${styles.wireLabel} cx-fade`} id="hubSpoke.wires.telemetry" style={{ left: 826, top: 331, '--i': 14 }}>
          {c.wires.telemetry}
        </Editable>

        <Packet d={`${HR_OUT} L772 107 L880 107`} dur={3.8} delay={1.6} />
        <Packet d={`${ENG_OUT} L772 107 L880 107`} dur={3.8} delay={2.9} />
        <Packet d={`${HR_OUT} L772 249 L880 249`} dur={3.8} delay={4.2} />
        <Packet d={TO_TELEMETRY} tone="muted" dur={1.8} delay={2.2} />

        <Spoke id="hr" spoke={c.hr} y={24} i={4} />
        <Spoke id="eng" spoke={c.eng} y={220} i={5} />

        <article className={`${styles.card} cx-card--hub ${styles.gateway} cx-in`} style={{ '--i': 6 }}>
          <header className={styles.gwHead}>
            <span className={styles.gwMark}>
              <Mark size={14} />
            </span>
            <Editable as="h3" id="hubSpoke.gateway.name" className={styles.cardTitle}>
              {g.name}
            </Editable>
          </header>
          <div className={styles.section}>
            <Editable as="p" id="hubSpoke.gateway.aliasesLabel" className="cx-label">
              {g.aliasesLabel}
            </Editable>
            <Pills id="hubSpoke.gateway.aliases" names={g.aliases} />
          </div>
          <div className={styles.section}>
            <Editable as="p" id="hubSpoke.gateway.toolsLabel" className="cx-label">
              {g.toolsLabel}
            </Editable>
            <Pills id="hubSpoke.gateway.tools" names={g.tools} />
          </div>
          <div className={styles.split}>
            <div className={styles.section}>
              <Editable as="p" id="hubSpoke.gateway.policiesLabel" className="cx-label">
                {g.policiesLabel}
              </Editable>
              <Editable as="p" id="hubSpoke.gateway.policies" className={styles.small}>
                {g.policies}
              </Editable>
            </div>
            <div className={styles.section}>
              <Editable as="p" id="hubSpoke.gateway.accessLabel" className="cx-label">
                {g.accessLabel}
              </Editable>
              <Editable as="p" id="hubSpoke.gateway.access" className={styles.small}>
                {g.access}
              </Editable>
            </div>
            <div className={styles.section}>
              <Editable as="p" id="hubSpoke.gateway.monitoringLabel" className="cx-label">
                {g.monitoringLabel}
              </Editable>
              <Editable as="p" id="hubSpoke.gateway.monitoring" className={styles.small}>
                {g.monitoring}
              </Editable>
            </div>
            <div className={styles.section}>
              <Editable as="p" id="hubSpoke.gateway.telemetryLabel" className="cx-label">
                {g.telemetryLabel}
              </Editable>
              <Editable as="p" id="hubSpoke.gateway.telemetry" className={styles.small}>
                {g.telemetry}
              </Editable>
            </div>
          </div>
        </article>

        <article className={`${styles.card} ${styles.backend} cx-in`} style={{ top: 24, height: 166, '--i': 7 }}>
          <Editable as="h3" id="hubSpoke.foundry.name" className={styles.cardTitle}>
            {c.foundry.name}
          </Editable>
          <Editable as="p" id="hubSpoke.foundry.models" className={styles.models}>
            {c.foundry.models}
          </Editable>
          <div className={styles.pills}>
            <span className="cx-pill cx-pill--blue">
              <Editable id="hubSpoke.foundry.type">{c.foundry.type}</Editable>
            </span>
          </div>
          <p className={styles.guardrail}>
            <Editable id="hubSpoke.foundry.guardrailLabel" className="cx-label">
              {c.foundry.guardrailLabel}
            </Editable>
            <Editable id="hubSpoke.foundry.guardrail" className={styles.guardrailValue}>
              {c.foundry.guardrail}
            </Editable>
          </p>
        </article>
        <article className={`${styles.card} ${styles.backend} cx-in`} style={{ top: 208, height: 82, '--i': 8 }}>
          <Editable as="h3" id="hubSpoke.hrtools.name" className={`${styles.cardTitle} cx-mono`}>
            {c.hrtools.name}
          </Editable>
          <Editable as="p" id="hubSpoke.hrtools.detail" className={styles.small}>
            {c.hrtools.detail}
          </Editable>
        </article>
        <article className={`${styles.card} ${styles.backend} ${styles.muted} cx-in`} style={{ top: 308, height: 88, '--i': 9 }}>
          <Editable as="h3" id="hubSpoke.telemetry.name" className={styles.cardTitle}>
            {c.telemetry.name}
          </Editable>
          <Editable as="p" id="hubSpoke.telemetry.detail" className={styles.small}>
            {c.telemetry.detail}
          </Editable>
        </article>

        <Editable as="p" id="hubSpoke.note" className={`${styles.note} cx-fade`} style={{ '--i': 14 }}>
          {c.note}
        </Editable>
        <p className={`${styles.quote} cx-fade`} style={{ '--i': 15 }}>
          <Editable id="hubSpoke.quote">{c.quote}</Editable>
          <Editable id="hubSpoke.source" className={styles.source}>
            {c.source}
          </Editable>
        </p>
      </Layer>
    </CxSlide>
  )
}
