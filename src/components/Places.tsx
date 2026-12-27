import type { CSSProperties } from 'react'
import { useLang } from '../lib/lang-context'
import { useBeirutTime, useReveal } from '../lib/hooks'

const ZONES = ['Asia/Beirut', 'Asia/Riyadh', 'Asia/Dubai']
const CLOCKS = ZONES.map((timeZone) => new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }))

/** Lebanon, where the work is done: real pictures, credited in the footer, and the time there and in the Gulf. */
export default function Places() {
  const { t } = useLang()
  const ref = useReveal<HTMLElement>()
  const now = useBeirutTime()
  const p = t.places
  const s = (i: number) => ({ '--i': i }) as CSSProperties
  return (
    <section className="places" id="places" ref={ref} aria-labelledby="places-h">
      <h2 id="places-h" className="section-h" data-reveal style={s(0)}>
        {p.heading}
      </h2>
      <figure className="places-a">
        <div className="places-img">
          <img src="/images/beirut-corniche-wide-960.webp" srcSet="/images/beirut-corniche-wide-960.webp 960w, /images/beirut-corniche-wide.webp 1920w" sizes="100vw" width="1920" height="1080" alt={p.corniche} loading="lazy" decoding="async" />
        </div>
        <figcaption>{p.corniche}</figcaption>
      </figure>
      <div className="places-time">
        <p className="places-note">{p.note}</p>
        <dl className="places-clocks">
          {p.cities.map((c, i) => (
            <div key={c}>
              <dt>{c}</dt>
              <dd dir="ltr">{CLOCKS[i].format(now)}</dd>
            </div>
          ))}
        </dl>
      </div>
      <figure className="places-c">
        <div className="places-img">
          <img src="/images/zaytunay-portrait.webp" width="546" height="683" alt={p.bay} loading="lazy" decoding="async" />
        </div>
        <figcaption>{p.bay}</figcaption>
      </figure>
    </section>
  )
}
