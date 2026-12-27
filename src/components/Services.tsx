import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useLang } from '../lib/lang-context'
import { usePrefersReducedMotion, useReveal } from '../lib/hooks'

const FIRST_ORDER = 1042
const STOCK = 12

/**
 * Three services as one working system: an order placed in the shop panel reaches the
 * business system, then the server. It runs once by itself when the panels come into view.
 */
export default function Services() {
  const { t } = useLang()
  const ref = useReveal<HTMLElement>()
  const panels = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const reduced = usePrefersReducedMotion()
  // step: 0 at rest, 1 in the shop, 2 in the system, 3 on the server
  const [{ done, step }, setRun] = useState({ done: 0, step: 0 })
  const [pressed, setPressed] = useState(false)
  const d = t.services.demo

  const place = () => {
    timers.current.forEach(clearTimeout)
    setRun((r) => ({ done: r.step ? r.done + 1 : r.done, step: 1 }))
    timers.current = [
      window.setTimeout(() => setRun((r) => ({ ...r, step: 2 })), 800),
      window.setTimeout(() => setRun((r) => ({ ...r, step: 3 })), 1600),
      window.setTimeout(() => setRun((r) => ({ done: r.done + 1, step: 0 })), 2800),
    ]
  }

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    if (reduced) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        io.disconnect()
        place()
      },
      { rootMargin: '0px 0px -45% 0px' },
    )
    io.observe(panels.current!)
    return () => io.disconnect()
  }, [reduced])

  const booked = done + (step >= 2 ? 1 : 0)
  const logged = done + (step >= 3 ? 1 : 0)
  const orders = Array.from({ length: booked }, (_, i) => FIRST_ORDER + i).slice(-3).reverse()
  const log = [
    'nginx     running',
    'erpnext   running',
    'backup    03:00 ok',
    ...Array.from({ length: logged }, (_, i) => [`checkout  200 #${FIRST_ORDER + i}`, `backup    #${FIRST_ORDER + i} saved`]).flat(),
  ].slice(-5)

  const demos = {
    web: (
      <div className="demo demo-shop">
        <span className="demo-soap" aria-hidden="true">
          <i />
        </span>
        <div className="demo-buy">
          <p>
            <strong>{d.product}</strong>
            <span dir="ltr">$9</span>
          </p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setPressed(true)
              place()
            }}
          >
            {step === 1 ? d.placed : d.place}
          </button>
        </div>
      </div>
    ),
    systems: (
      <div className="demo demo-erp">
        <p className="demo-stock">
          <span>{d.stock}</span>
          <strong key={booked}>{STOCK - (booked % STOCK)}</strong>
        </p>
        <ul>
          {orders.length === 0 && <li>{d.waiting}</li>}
          {orders.map((n) => (
            <li key={n}>
              <span>
                {d.order} <bdi>{n}</bdi>
              </span>
              <span>{d.invoiced}</span>
            </li>
          ))}
        </ul>
      </div>
    ),
    servers: (
      <div className="demo demo-log" dir="ltr" translate="no">
        {log.map((l, i) => (
          <p key={`${logged}-${i}`} className={logged && i > 2 ? 'is-new' : undefined}>
            {l}
          </p>
        ))}
      </div>
    ),
  }

  return (
    <section className="services" id="services" ref={ref} aria-labelledby="services-h">
      <div className="services-head">
        <h2 id="services-h" className="section-h" data-reveal style={{ '--i': 0 } as CSSProperties}>
          {t.services.heading}
        </h2>
        <p className="services-lead" data-reveal style={{ '--i': 1 } as CSSProperties}>
          {t.services.lead}
        </p>
      </div>
      <div className="services-panels" ref={panels} data-step={step}>
        {t.services.groups.map((g, i) => (
          <article className={`panel panel-${g.id}${step === i + 1 ? ' is-lit' : ''}`} key={g.id} aria-labelledby={`panel-${g.id}`}>
            <div className="panel-head">
              <h3 id={`panel-${g.id}`}>{g.title}</h3>
              <p>{g.summary}</p>
            </div>
            <div className="panel-demo">
              {demos[g.id]}
              <span className="demo-sample">{t.work.sample}</span>
              {/* only speaks after a press, never for the automatic first run */}
              {g.id === 'web' && (
                <p className="services-status" role="status">
                  {pressed && (step === 0 ? d.done : d.travelling)}
                </p>
              )}
            </div>
            <div className="panel-list">
              {g.items.map((it, n) => (
                <details key={it.name} name={`services-${g.id}`} open={n === 0}>
                  <summary>{it.name}</summary>
                  <p>{it.note}</p>
                </details>
              ))}
            </div>
          </article>
        ))}
        <span className="services-runner" aria-hidden="true" />
      </div>
    </section>
  )
}
