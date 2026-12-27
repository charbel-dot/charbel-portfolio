import type { CSSProperties } from 'react'
import { CONTACT, mailto, whatsapp } from '../content'
import { useLang } from '../lib/lang-context'
import { beirutParts, useBeirutTime, useReveal } from '../lib/hooks'

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function Contact() {
  const { t } = useLang()
  const ref = useReveal<HTMLElement>()
  const { label } = beirutParts(useBeirutTime())
  const c = t.contact
  const s = (i: number) => ({ '--i': i }) as CSSProperties

  return (
    <section className="contact" id="contact" ref={ref} aria-labelledby="contact-h">
      <div className="contact-head">
        <h2 id="contact-h" className="section-h" data-reveal style={s(0)}>
          {c.heading}
        </h2>
        <div className="contact-lead" data-reveal style={s(1)}>
          <p>{c.lead}</p>
          <p className="contact-status">
            {c.status}
            <span>{c.place(label)}</span>
          </p>
        </div>
      </div>
      <ul className="contact-rows">
        <li className="contact-row" data-reveal style={s(1)}>
          <a href={mailto(c.mailSubject)} dir="ltr" data-cursor={c.cursor.write}>
            {c.email}
          </a>
        </li>
        <li className="contact-row" data-reveal style={s(2)}>
          <a href={whatsapp(c.waText)} target="_blank" rel="noopener" data-cursor={c.cursor.chat}>
            {c.whatsapp}
          </a>
        </li>
        <li className="contact-row" data-reveal style={s(3)}>
          <a href={CONTACT.instagramUrl} target="_blank" rel="noopener" data-cursor={c.cursor.look}>
            {c.instagram}
          </a>
        </li>
        <li className="contact-row contact-row-greet" data-reveal style={s(4)}>
          <a href={mailto(c.mailSubject)} aria-label={c.greetingLabel} data-cursor={c.cursor.write}>
            <span>{c.greeting}</span>
            <span className="contact-go">
              <Arrow />
            </span>
          </a>
        </li>
      </ul>
    </section>
  )
}
