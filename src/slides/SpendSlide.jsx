import { Editable } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { ArrowRight } from '../components/Diagram.jsx'
import { spend as c } from '../data/content.js'
import styles from './SpendSlide.module.css'

/* Schematic visuals only: no figures, just the shape of each control. */
function LimitMeter() {
  return (
    <div className={styles.meter}>
      <span className={styles.track}>
        <span className={`${styles.fill} cx-grow-x`} style={{ '--i': 8 }} />
      </span>
      <span className={styles.limitLine} />
      <span className={`${styles.limitLabel} cx-mono`}>limit</span>
      <span className={`${styles.meterLabel} cx-mono`}>estimated spend</span>
      <span className={`${styles.stamp} cx-pop`} style={{ '--i': 37 }}>
        403
      </span>
    </div>
  )
}

const BARS = [
  { model: 'gpt-5-mini', bars: [{ team: 'hr', h: 64 }, { team: 'eng', h: 44 }] },
  { model: 'gpt-5.1', bars: [{ team: 'eng', h: 52 }] },
]

function CallerBars() {
  let n = 0
  return (
    <div className={styles.bars}>
      {BARS.map((group) => (
        <div key={group.model} className={styles.barGroup}>
          <div className={styles.barRow}>
            {group.bars.map((bar) => (
              <span
                key={bar.team}
                className={`${styles.bar} ${styles[bar.team]} cx-grow-y`}
                style={{ height: bar.h, '--i': 9 + n++ }}
              />
            ))}
          </div>
          <span className={`${styles.barLabel} cx-mono`}>{group.model}</span>
        </div>
      ))}
      <div className={styles.key}>
        <span>
          <i className={styles.hr} />
          {c.callers[0]}
        </span>
        <span>
          <i className={styles.eng} />
          {c.callers[1]}
        </span>
      </div>
    </div>
  )
}

function Chargeback() {
  return (
    <div className={styles.split}>
      <div className={styles.splitBar}>
        <span className={`${styles.hrSeg} cx-grow-x`} style={{ '--i': 12 }} />
        <span className={`${styles.engSeg} cx-grow-x`} style={{ '--i': 14 }} />
      </div>
      <ul className={styles.centres}>
        {c.centres.map((centre) => (
          <li key={centre.id}>
            <i className={styles[centre.id]} />
            <span className="cx-mono">{centre.code}</span>
            <Editable id={`spend.centres.${centre.id}`}>{centre.label}</Editable>
          </li>
        ))}
      </ul>
    </div>
  )
}

const LEVELS = [
  { label: '100%', y: 26 },
  { label: '80%', y: 46 },
  { label: '50%', y: 76 },
]

function BudgetChart() {
  return (
    <svg className={styles.chart} width="224" height="110" viewBox="0 0 224 110" aria-hidden="true" focusable="false">
      {LEVELS.map((level) => (
        <g key={level.label}>
          <line x1="12" x2="184" y1={level.y} y2={level.y} className={styles.level} />
          <text x="190" y={level.y + 3.5} className={styles.levelLabel}>
            {level.label}
          </text>
        </g>
      ))}
      <path d="M12 100 C52 97 84 90 112 78 S160 54 180 40" pathLength="1" className={`${styles.spendLine} cx-draw`} style={{ '--i': 16 }} />
      <circle cx="166" cy="46.6" r="4" className={`${styles.alert} cx-pop`} style={{ '--i': 22 }} />
      <circle cx="180" cy="40" r="3" className={`${styles.endDot} cx-pop`} style={{ '--i': 23 }} />
    </svg>
  )
}

const VISUALS = { limit: LimitMeter, observe: CallerBars, attribute: Chargeback, bill: BudgetChart }

export default function SpendSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="spend.section">
      <Head id="spend" kicker={c.kicker} title={c.title} lede={c.lede} />

      <div className={styles.steps}>
        {c.steps.map((step, i) => {
          const Visual = VISUALS[step.id]
          return (
            <article key={step.id} className={`${styles.card} cx-in`} style={{ '--i': 3 + i }}>
              <div className={styles.visual}>
                <Visual />
              </div>
              <p className={styles.verb}>
                <span>{step.n}</span>
                <Editable id={`spend.steps.${step.id}.verb`}>{step.verb}</Editable>
              </p>
              <Editable as="h3" id={`spend.steps.${step.id}.title`} className={styles.cardTitle}>
                {step.title}
              </Editable>
              <Editable as="p" id={`spend.steps.${step.id}.text`} className={styles.cardText} multiline>
                {step.text}
              </Editable>
              {step.id === 'limit' && (
                <div className={styles.tags}>
                  <Editable id="spend.limitTags.tokens" className="cx-pill cx-pill--amber">
                    {c.limitTags.tokens}
                  </Editable>
                  <Editable id="spend.limitTags.cost" className="cx-pill cx-pill--red">
                    {c.limitTags.cost}
                  </Editable>
                </div>
              )}
            </article>
          )
        })}
        {[0, 1, 2].map((k) => (
          <span key={k} className={`${styles.arrow} cx-fade`} style={{ left: 264 + k * 296 + 4, '--i': 7 + k }}>
            <ArrowRight width={24} height={12} />
          </span>
        ))}
      </div>

      <p className={`${styles.quote} cx-fade`} style={{ '--i': 12 }}>
        <Editable id="spend.quote">{c.quote}</Editable>
        <Editable id="spend.source" className={styles.source}>
          {c.source}
        </Editable>
      </p>
    </CxSlide>
  )
}
