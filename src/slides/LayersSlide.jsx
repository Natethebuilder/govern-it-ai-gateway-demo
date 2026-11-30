import { Editable } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Layer, Packet, Svg, Wire, keepIds } from '../components/Diagram.jsx'
import { layers } from '../data/content.js'
import styles from './LayersSlide.module.css'

const TONE = { '01': styles.tHub, '02': styles.tTeam, '03': styles.tIdentity, '04': styles.tBase }
const STEP_Y = [44, 132, 220, 308]
const TRACE = `M20 ${STEP_Y[0] + 12} L20 ${STEP_Y[3] + 12} L20 386`

export default function LayersSlide({ index }) {
  const order = layers.items.length
  return (
    <CxSlide index={index} section={layers.section} sectionId="layers.section">
      <Head id="layers" kicker={layers.kicker} title={layers.title} lede={layers.lede} />

      <div className={styles.bands}>
        {layers.items.map((band, i) => (
          <section
            key={band.id}
            className={`${styles.band} ${styles[`band${band.n}`]} cx-in`}
            style={{ '--i': 3 + (order - 1 - i) }}
          >
            <div className={styles.name}>
              <span className={`${styles.tag} ${TONE[band.n]}`}>{band.n}</span>
              <div>
                <Editable as="h3" id={`layers.items.${band.id}.name`} className={styles.bandTitle}>
                  {band.name}
                </Editable>
                <Editable as="p" id={`layers.items.${band.id}.owner`} className={styles.owner}>
                  {band.owner}
                </Editable>
              </div>
            </div>
            <div className={styles.parts}>
              <div className={styles.pills}>
                {band.parts.map((part, p) => (
                  <Editable key={part} id={`layers.items.${band.id}.parts.${p}`} className={`cx-pill ${styles.pill}`}>
                    {part}
                  </Editable>
                ))}
              </div>
              {band.production && (
                <div className={styles.pills}>
                  <Editable id="layers.production" className={styles.prodLabel}>
                    {layers.production}
                  </Editable>
                  {band.production.map((part, p) => (
                    <Editable key={part} id={`layers.items.${band.id}.production.${p}`} className={`cx-pill cx-pill--ghost ${styles.pill}`}>
                      {part}
                    </Editable>
                  ))}
                </div>
              )}
            </div>
          </section>
        ))}
      </div>

      <Layer x={904} y={204} w={312} h={430} className={styles.trace}>
        <Editable as="p" id="layers.trace.title" className={`cx-label ${styles.traceTitle} cx-fade`} style={{ '--i': 7 }}>
          {layers.trace.title}
        </Editable>
        <Svg w={312} h={430}>
          <Wire d={TRACE} tone="blue" i={8} className={styles.traceWire} />
        </Svg>
        <Packet d={TRACE} dur={3.6} delay={1.8} />
        {layers.trace.steps.map((step, i) => (
          <div key={step.id} className={`${styles.step} cx-in`} style={{ top: STEP_Y[i], '--i': 9 + i }}>
            <span className={`${styles.tag} ${TONE[step.layer]}`}>{step.layer}</span>
            <Editable as="p" id={`layers.trace.steps.${step.id}`} className={styles.stepText}>
              {keepIds(step.text)}
            </Editable>
          </div>
        ))}
        <div className={`${styles.step} ${styles.stepBase} cx-in`} style={{ top: 374, '--i': 13 }}>
          <span className={`${styles.tag} ${TONE['04']}`}>04</span>
          <Editable as="p" id="layers.trace.foundation" className={styles.stepText}>
            {layers.trace.foundation}
          </Editable>
        </div>
      </Layer>
    </CxSlide>
  )
}
