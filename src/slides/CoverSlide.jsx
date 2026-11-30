import { Editable } from '@deckio/deck-engine'
import CxSlide from '../components/CxSlide.jsx'
import { Wordmark } from '../components/Brand.jsx'
import HubNetwork from '../components/HubNetwork.jsx'
import { cover } from '../data/content.js'
import styles from './CoverSlide.module.css'

export default function CoverSlide({ index }) {
  return (
    <CxSlide index={index} tone="dark" footer={false} className={styles.cover}>
      <div className={`${styles.brand} cx-fade`} style={{ '--i': 0 }}>
        <Wordmark size={22} />
      </div>

      <div className={styles.text}>
        <Editable as="p" id="cover.kicker" className="cx-kicker cx-in" style={{ '--i': 1 }}>
          {cover.kicker}
        </Editable>
        <Editable as="h1" id="cover.title" className={`${styles.title} cx-in`} style={{ '--i': 2 }}>
          {cover.title}
        </Editable>
        <Editable as="p" id="cover.lede" className={`${styles.lede} cx-in`} style={{ '--i': 3 }} multiline>
          {cover.lede}
        </Editable>
      </div>

      <Editable as="p" id="cover.audience" className={`${styles.audience} cx-fade`} style={{ '--i': 5 }}>
        {cover.audience}
      </Editable>

      <HubNetwork x={600} y={40} zone={cover.zone} hub={cover.hub} external={cover.external} />
    </CxSlide>
  )
}
