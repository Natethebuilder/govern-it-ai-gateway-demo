import { Editable } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Arrowhead, Layer, Packet, Svg, Wire } from '../components/Diagram.jsx'
import { eu as c } from '../data/content.js'
import styles from './EuSlide.module.css'

/* Layer coordinates: the EU Data Zone spans x 0–812; outside starts at 852. */
const USER_AGENT = 'M156 196 L188 196'
const AGENT_GW = 'M324 196 L356 196'
const GW_MODELS = 'M506 178 C531 178 531 92 556 92'
const GW_TOOLS = 'M506 196 L556 196'
const GW_TELEMETRY = 'M506 214 C531 214 531 292 556 292'
const GW_LEARN = 'M431 154 L431 34 L838 34 C858 34 858 98 868 98'
const GW_GITLAB = 'M431 238 L431 292'

function Node({ id, node, x, y, w, h, tone = '', i }) {
  return (
    <div className={`${styles.node} ${tone} cx-in`} style={{ left: x, top: y, width: w, height: h, '--i': i }}>
      <Editable as="p" id={`eu.${id}.name`} className={styles.nodeName}>
        {node.name}
      </Editable>
      <Editable as="p" id={`eu.${id}.detail`} className={styles.nodeDetail}>
        {node.detail}
      </Editable>
    </div>
  )
}

export default function EuSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="eu.section">
      <Head id="eu" kicker={c.kicker} title={c.title} lede={c.lede} />

      <Layer x={64} y={196} w={1152} h={452}>
        <div className={`${styles.zone} cx-fade`} style={{ '--i': 2 }} />
        <Editable as="p" id="eu.zone" className={`${styles.zoneLabel} cx-fade`} style={{ '--i': 3 }}>
          {c.zone}
        </Editable>
        <Editable as="p" id="eu.outside" className={`cx-label ${styles.outsideLabel} cx-fade`} style={{ '--i': 3 }}>
          {c.outside}
        </Editable>

        <Svg w={1152} h={452}>
          <Wire d={USER_AGENT} tone="blue" i={6} />
          <Wire d={AGENT_GW} tone="blue" i={7} />
          <Wire d={GW_MODELS} tone="blue" i={9} />
          <Wire d={GW_TOOLS} tone="blue" i={9} />
          <Wire d={GW_TELEMETRY} tone="muted" dashed i={10} />
          <Wire d={GW_GITLAB} tone="blue" i={10} />
          <Wire d={GW_LEARN} tone="amber" dashed i={12} />
          <Arrowhead x={187} y={196} tone="blue" i={7} />
          <Arrowhead x={355} y={196} tone="blue" i={8} />
          <Arrowhead x={555} y={92} tone="blue" i={10} />
          <Arrowhead x={555} y={196} tone="blue" i={10} />
          <Arrowhead x={555} y={292} tone="muted" i={11} />
          <Arrowhead x={431} y={291} angle={90} tone="blue" i={11} />
          <Arrowhead x={867} y={98} tone="amber" i={13} />
        </Svg>

        <Packet d={`M156 196 L506 196 L506 178 ${GW_MODELS.replace('M506 178 ', '')}`} dur={3.2} delay={1.4} />
        <Packet d="M156 196 L556 196" dur={3.2} delay={2.8} />
        <Packet d={`M156 196 L431 196 ${GW_GITLAB.replace('M431 238', 'L431 238')}`} dur={3.2} delay={2.1} />
        <Packet d={GW_LEARN} tone="amber" dur={3} delay={1.8} className={styles.learnPacket} />

        <Node id="user" node={c.user} x={20} y={166} w={136} h={60} i={4} />
        <Node id="agent" node={c.agent} x={188} y={166} w={136} h={60} i={5} />
        <Node id="gateway" node={c.gateway} x={356} y={154} w={150} h={84} tone={styles.gateway} i={6} />
        <Node id="models" node={c.models} x={556} y={50} w={236} h={84} i={8} />
        <Node id="hrtools" node={c.hrtools} x={556} y={166} w={236} h={60} i={9} />
        <Node id="telemetry" node={c.telemetry} x={556} y={262} w={236} h={60} tone={styles.quiet} i={10} />
        <Node id="gitlabSelf" node={c.gitlabSelf} x={331} y={292} w={200} h={52} i={11} />

        <Node id="learn" node={c.learn} x={868} y={62} w={284} h={72} tone={styles.learn} i={12} />
        <Node id="gitlab" node={c.gitlab} x={868} y={166} w={284} h={60} tone={styles.optional} i={13} />
        <Node id="workiq" node={c.workiq} x={868} y={262} w={284} h={60} tone={styles.optional} i={14} />

        <span className={`${styles.block} cx-pop`} style={{ left: 812, top: 34 }} aria-hidden="true">
          <svg width="12" height="12" viewBox="0 0 16 16">
            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
        </span>
        <Editable as="p" id="eu.block" className={`${styles.blockLabel} cx-fade`}>
          {c.block}
        </Editable>
        <Editable as="p" id="eu.openItem" className={`${styles.openItem} cx-fade`} style={{ '--i': 16 }}>
          {c.openItem}
        </Editable>

        <div className={`${styles.strip} cx-fade`} style={{ '--i': 15 }}>
          <p>
            <Editable id="eu.regionsLabel" className="cx-label">
              {c.regionsLabel}
            </Editable>
            <Editable id="eu.regions" className={styles.mono}>
              {c.regions}
            </Editable>
          </p>
          <p>
            <Editable id="eu.instantLabel" className="cx-label">
              {c.instantLabel}
            </Editable>
            <Editable id="eu.instant">{c.instant}</Editable>
          </p>
        </div>
      </Layer>
    </CxSlide>
  )
}
