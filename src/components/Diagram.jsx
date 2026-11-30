/*
 * Diagram primitives. A diagram is a positioned `.cx-layer` holding an SVG for
 * wires, absolutely positioned HTML nodes, and packets that travel along the
 * same paths. Everything inside a layer shares its top-left origin, so a wire's
 * `d` doubles as the packet's motion path.
 */

const cls = (...parts) => parts.filter(Boolean).join(' ')

/** Joins hyphenated identifiers (hr-chat, gpt-5-mini) so lines never break inside them. */
export const keepIds = (text) => text.replace(/(\w)-(?=\w)/g, '$1-\u2060')

/** Positioned container that sets the coordinate origin for a diagram. */
export function Layer({ x = 0, y = 0, w, h, className, style, children }) {
  return (
    <div className={cls('cx-layer', className)} style={{ left: x, top: y, width: w, height: h, ...style }}>
      {children}
    </div>
  )
}

/** SVG canvas the size of its layer. */
export function Svg({ w, h, className, children }) {
  return (
    <svg className={cls('cx-svg', className)} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

/**
 * A connector. Solid wires draw themselves in; dashed wires fade in.
 * `i` staggers the entrance with the other animated elements on the slide.
 */
export function Wire({ d, tone, dashed, thick, i = 0, className }) {
  return (
    <path
      d={d}
      pathLength={dashed ? undefined : 1}
      className={cls('cx-wire', tone && `cx-wire--${tone}`, dashed ? 'cx-wire--dash cx-fade' : 'cx-draw', thick && 'cx-wire--thick', className)}
      style={{ '--i': i }}
    />
  )
}

/** Small open arrowhead pointing along `angle` (degrees, 0 = right). */
export function Arrowhead({ x, y, angle = 0, tone, i = 0, size = 6 }) {
  const color = tone ? `var(--cx-${tone})` : 'var(--cx-line-2)'
  return (
    <path
      d={`M${-size} ${-size * 0.75} L0 0 L${-size} ${size * 0.75}`}
      transform={`translate(${x} ${y}) rotate(${angle})`}
      className="cx-head-arrow cx-fade"
      style={{ stroke: color, '--i': i }}
    />
  )
}

/** A dot that travels along `d` while the slide is on screen. */
export function Packet({ d, dur = 2.8, delay = 0, tone, className }) {
  return (
    <span
      className={cls('cx-packet', tone && `cx-packet--${tone}`, className)}
      style={{ offsetPath: `path('${d}')`, '--dur': `${dur}s`, '--d': `${delay}s` }}
      aria-hidden="true"
    />
  )
}

export function Check({ size = 14, className, strokeWidth = 2 }) {
  return (
    <svg className={cls('cx-icon', className)} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M3.2 8.4l3.1 3.1 6.5-7" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Cross({ size = 14, className, strokeWidth = 2 }) {
  return (
    <svg className={cls('cx-icon', className)} width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  )
}

/** Thin arrow used between steps. */
export function ArrowRight({ width = 28, height = 12, className }) {
  return (
    <svg className={cls('cx-icon', className)} width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden="true" focusable="false">
      <path
        d={`M1 ${height / 2}H${width - 2}M${width - 7} 1.5L${width - 1.5} ${height / 2}L${width - 7} ${height - 1.5}`}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}
