import { Editable, Slide } from '@deckio/deck-engine'
import Stage from './Stage.jsx'
import { Mark } from './Brand.jsx'
import { deck } from '../data/content.js'

const two = (n) => String(n).padStart(2, '0')

/**
 * A Contoso slide: the scaled 1280×720 stage plus the footer. Light by
 * default; `tone="dark"` for the cover, the demo hand-off and questions.
 */
export default function CxSlide({ index, tone = 'light', section, sectionId, footer = true, className = '', children }) {
  return (
    <Slide index={index} className={`cx-slide${tone === 'dark' ? ' cx-slide--dark' : ''} ${className}`.trim()}>
      <Stage>
        {children}
        {footer && (
          <footer className="cx-footer">
            <span className="cx-footer__brand">
              <Mark size={13} />
              <Editable id="deck.footer">{deck.footer}</Editable>
            </span>
            <span className="cx-footer__meta">
              {section && <Editable id={sectionId}>{section}</Editable>}
              <span className="cx-footer__num">{two(index + 1)}</span>
            </span>
          </footer>
        )}
      </Stage>
    </Slide>
  )
}

/** Kicker, title and optional lede, top left. */
export function Head({ id, kicker, title, lede, className = '', style }) {
  return (
    <header className={`cx-head ${className}`.trim()} style={style}>
      {kicker && (
        <Editable as="p" id={`${id}.kicker`} className="cx-kicker cx-in" style={{ '--i': 0 }}>
          {kicker}
        </Editable>
      )}
      <Editable as="h2" id={`${id}.title`} className="cx-title cx-in" style={{ '--i': 1 }}>
        {title}
      </Editable>
      {lede && (
        <Editable as="p" id={`${id}.lede`} className="cx-lede cx-in" style={{ '--i': 2 }} multiline>
          {lede}
        </Editable>
      )}
    </header>
  )
}
