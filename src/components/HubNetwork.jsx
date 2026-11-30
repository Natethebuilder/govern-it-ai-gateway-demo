import { Layer, Packet, Svg, Wire } from './Diagram.jsx'
import styles from './HubNetwork.module.css'

/*
 * The architecture at a glance, on a 640×640 canvas: Contoso teams (left) call
 * the gateway hub, which reaches the central models and hr-tools (right), all
 * inside the EU Data Zone. Microsoft Learn sits outside, on a dashed line.
 * No packets flow to gpt-5.4: premium-chat is restricted, so nobody calls it.
 */
const C = [320, 320]
const TEAMS = [
  { id: 'hr', label: 'HR', at: [142.5, 217.5] },
  { id: 'eng', label: 'ENG', at: [142.5, 422.5] },
]
const MORE_TEAMS = [
  [115, 320],
  [205.4, 150.1],
  [205.4, 489.9],
]
const BACKENDS = [
  { id: 'mini', label: 'gpt-5-mini', at: [477, 188.2], flow: true },
  { id: 'g51', label: 'gpt-5.1', at: [519.7, 273.9], flow: true },
  { id: 'g54', label: 'gpt-5.4', at: [519.7, 366.1], flow: false },
  { id: 'tools', label: 'hr-tools', at: [477, 451.8], flow: true },
]
const LEARN = [480, 576]

const line = (a, b) => `M${a[0]} ${a[1]} L${b[0]} ${b[1]}`
const place = ([x, y]) => ({ left: x, top: y })

export default function HubNetwork({ x, y, zone, hub, external, className = '' }) {
  return (
    <Layer x={x} y={y} w={640} h={640} className={`${styles.net} ${className}`.trim()}>
      <div className={`${styles.grid} cx-fade`} style={{ '--i': 0 }} aria-hidden="true" />
      <Svg w={640} h={640}>
        <circle cx={C[0]} cy={C[1]} r={262} className={`${styles.zone} cx-fade`} style={{ '--i': 2 }} />
        {MORE_TEAMS.map((p, i) => (
          <Wire key={`more-${i}`} d={line(p, C)} dashed className={styles.faintWire} i={6} />
        ))}
        {TEAMS.map((t, i) => (
          <Wire key={t.id} d={line(t.at, C)} tone="sky" i={4 + i} className={styles.teamWire} />
        ))}
        {BACKENDS.map((b, i) => (
          <Wire key={b.id} d={line(C, b.at)} i={6 + i} className={styles.backendWire} />
        ))}
        <Wire d={line(C, LEARN)} dashed tone="amber" i={10} />
      </Svg>

      <span className={`${styles.zoneLabel} cx-fade`} style={{ '--i': 3 }}>
        {zone}
      </span>

      <Packet d={line(TEAMS[0].at, C)} tone="sky" dur={2.4} delay={1.6} />
      <Packet d={line(TEAMS[1].at, C)} tone="sky" dur={2.4} delay={2.5} />
      {BACKENDS.filter((b) => b.flow).map((b, i) => (
        <Packet key={b.id} d={line(C, b.at)} tone="sky" dur={2.2} delay={2.1 + i * 0.7} />
      ))}
      <Packet d={line(C, LEARN)} tone="amber" dur={3} delay={3.4} />

      {MORE_TEAMS.map((p, i) => (
        <span key={`more-node-${i}`} className={`${styles.moreTeam} cx-pop`} style={{ ...place(p), '--i': 8 + i }} />
      ))}
      {TEAMS.map((t, i) => (
        <span key={t.id} className={`${styles.team} cx-pop`} style={{ ...place(t.at), '--i': 7 + i }}>
          {t.label}
        </span>
      ))}
      {BACKENDS.map((b, i) => (
        <span
          key={b.id}
          className={`${styles.backend} ${b.flow ? '' : styles.idle} cx-pop`}
          style={{ ...place(b.at), '--i': 9 + i }}
        >
          {b.label}
        </span>
      ))}
      <span className={`${styles.learn} cx-pop`} style={{ ...place(LEARN), '--i': 13 }}>
        learn
        <small>{external}</small>
      </span>

      <div className={styles.hubWrap} style={place(C)}>
        <span className={`${styles.ring} cx-live-only`} aria-hidden="true" />
        <span className={`${styles.ring} ${styles.ring2} cx-live-only`} aria-hidden="true" />
        <span className={`${styles.hub} cx-pop`} style={{ '--i': 5 }}>
          {hub}
        </span>
      </div>
    </Layer>
  )
}
