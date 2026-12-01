import { Editable, EditableList } from '@deckio/deck-engine'
import CxSlide, { Head } from '../components/CxSlide.jsx'
import { Arrowhead, Layer, Packet, Svg, Wire, keepIds } from '../components/Diagram.jsx'
import { Mark } from '../components/Brand.jsx'
import { slz as c } from '../data/content.js'
import styles from './SlzSlide.module.css'

/*
 * An indented management-group tree, like the SLZ reference diagram's hierarchy. Rows sit at fixed tops in the tree
 * layer; rails run at x 12 (management groups) and x 40 (subscriptions), with a tick into each row's middle.
 */
const TOPS = { contoso: 0, platform: 40, connectivity: 76, management: 116, corp: 164, aihub: 200, hr: 250, eng: 290, sandbox: 338, pilot: 374 }
const HEIGHTS = { group: 26, sub: 34, hub: 40 }
const INDENT = [0, 28, 56]
const RAILS =
  'M12 26 L12 351 M12 53 L28 53 M12 177 L28 177 M12 351 L28 351 ' +
  'M40 66 L40 133 M40 93 L56 93 M40 133 L56 133 ' +
  'M40 190 L40 307 M40 220 L56 220 M40 267 L56 267 M40 307 L56 307 ' +
  'M40 364 L40 391 M40 391 L56 391'
const TO_NETWORK_HUB = 'M526 220 C576 220 576 93 526 93'

function TreeRow({ row, i }) {
  const style = { top: TOPS[row.id], left: INDENT[row.depth], height: HEIGHTS[row.kind], '--i': i }
  if (row.kind === 'group') {
    return (
      <Editable as="p" id={`slz.tree.${row.id}.name`} className={`${styles.group} cx-fade`} style={style}>
        {row.name}
      </Editable>
    )
  }
  return (
    <div className={`${styles.sub} ${row.kind === 'hub' ? styles.hub : ''} ${row.kind === 'hub' ? 'cx-pop' : 'cx-in'}`} style={style}>
      {row.kind === 'hub' && <Mark size={18} />}
      <Editable id={`slz.tree.${row.id}.name`} className={styles.subName}>
        {row.name}
      </Editable>
      <Editable id={`slz.tree.${row.id}.detail`} className={styles.subDetail}>
        {row.detail}
      </Editable>
    </div>
  )
}

export default function SlzSlide({ index }) {
  return (
    <CxSlide index={index} section={c.section} sectionId="slz.section">
      <Head id="slz" kicker={c.kicker} title={c.title} lede={c.lede} />

      <Editable as="p" id="slz.treeLabel" className={`cx-label ${styles.treeLabel} cx-fade`} style={{ '--i': 3 }}>
        {c.treeLabel}
      </Editable>
      <Layer x={64} y={232} w={700} h={408}>
        <Svg w={700} h={408}>
          <Wire d={RAILS} tone="muted" i={4} />
          <Wire d={TO_NETWORK_HUB} tone="blue" dashed i={14} />
          <Arrowhead x={527} y={93} angle={180} tone="blue" i={15} />
        </Svg>
        <Packet d={TO_NETWORK_HUB} dur={2.6} delay={2.2} />
        {c.tree.map((row, k) => (
          <TreeRow key={row.id} row={row} i={4 + k} />
        ))}
        <Editable as="span" id="slz.link" className={`${styles.link} cx-fade`} style={{ '--i': 15 }}>
          {c.link}
        </Editable>
      </Layer>

      <Editable as="p" id="slz.controlsLabel" className={`cx-label ${styles.controlsLabel} cx-fade`} style={{ '--i': 3 }}>
        {c.controlsLabel}
      </Editable>
      <EditableList id="slz.controls" items={c.controls} keyOf={(item) => item.id} className={styles.controls} itemClassName={styles.control}>
        {(item, i) => (
          <article className="cx-in" style={{ '--i': 6 + i * 2 }}>
            <div className={styles.controlHead}>
              <Editable as="h3" id={`slz.controls.${item.id}.name`} className={styles.controlName}>
                {item.name}
              </Editable>
              <Editable id={`slz.controls.${item.id}.status`} className={`cx-pill cx-pill--${item.tone} ${styles.status}`}>
                {item.status}
              </Editable>
            </div>
            <Editable as="p" id={`slz.controls.${item.id}.text`} className={styles.controlText} multiline>
              {keepIds(item.text)}
            </Editable>
          </article>
        )}
      </EditableList>

      <p className={`${styles.quote} cx-fade`} style={{ '--i': 16 }}>
        <Editable id="slz.quote" className={styles.quoteText}>
          {c.quote}
        </Editable>
        <Editable id="slz.source" className="cx-label">
          {c.source}
        </Editable>
      </p>
    </CxSlide>
  )
}
