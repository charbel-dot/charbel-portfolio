import type { CSSProperties } from 'react'
import { useLang } from '../lib/lang-context'
import { useReveal } from '../lib/hooks'

export default function About() {
  const { t } = useLang()
  const ref = useReveal<HTMLElement>()
  const s = (i: number) => ({ '--i': i }) as CSSProperties
  return (
    <section className="about" id="about" ref={ref} aria-labelledby="about-h">
      <div className="about-text">
        <h2 id="about-h" className="about-h" data-reveal style={s(0)}>
          {t.about.heading}
        </h2>
        <p className="about-p" data-reveal style={s(1)}>
          <strong>{t.about.name}</strong> {t.about.p1}
        </p>
        <p className="about-p2" data-reveal style={s(2)}>
          {t.about.p2}
        </p>
        <dl className="about-facts" data-reveal style={s(3)}>
          {t.about.facts.map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="about-photo">
        <img
          src="/images/cedar-tall-560.webp"
          srcSet="/images/cedar-tall-560.webp 560w, /images/cedar-tall.webp 1100w"
          sizes="(max-width: 900px) 100vw, 60vw"
          width="1100"
          height="1100"
          alt={t.about.photoAlt}
          loading="lazy"
          decoding="async"
        />
      </div>
    </section>
  )
}
