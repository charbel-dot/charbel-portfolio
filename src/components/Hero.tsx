import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'
import { useLang } from '../lib/lang-context'
import { beirutParts, phaseOf, useBeirutTime, useHydrated, usePrefersReducedMotion } from '../lib/hooks'
import { useTheme } from '../lib/theme-context'
import type { DeskScene } from '../scene/desk'
import { CARD_SPOTS, isCardSpot, type CardSpot, type SpotId } from '../scene/hotspots'
import Terminal, { type Line } from './Terminal'
import RoomCard from './RoomCard'

/** Dev only: ?poster renders the bare room so posters can be captured. */
const POSTER_MODE = import.meta.env.DEV && new URLSearchParams(location.search).has('poster')
if (POSTER_MODE) document.documentElement.classList.add('poster-mode')

const LIST: (CardSpot | 'monitor')[] = ['monitor', ...CARD_SPOTS]

type Tip = { id: SpotId; x: number; y: number } | null

export default function Hero() {
  const { t, lang } = useLang()
  const stageRef = useRef<HTMLDivElement>(null)
  const sceneRef = useRef<DeskScene | null>(null)
  const termRef = useRef<HTMLElement>(null)
  const [ready, setReady] = useState(false)
  const [flat, setFlat] = useState(false)
  const [selected, setSelected] = useState<SpotId | null>(null)
  const [tip, setTip] = useState<Tip>(null)
  const [paused, setPaused] = useState(false)
  const reduced = usePrefersReducedMotion()
  const hydrated = useHydrated()
  const { theme } = useTheme()
  const themeRef = useRef(theme)
  const returnFocus = useRef<HTMLElement | null>(null)
  const now = useBeirutTime()
  const { label, hour } = beirutParts(now)
  const phase = phaseOf(hour)

  useEffect(() => {
    themeRef.current = theme
  }, [theme])

  const select = useCallback((id: SpotId) => {
    if (document.activeElement instanceof HTMLElement && !document.activeElement.closest('.room-card')) {
      returnFocus.current = document.activeElement
    }
    setTip(null)
    setSelected(id)
    // on phones the card is a sheet over the page: bring the room back into view above it
    if (matchMedia('(max-width: 760px)').matches && window.scrollY > 40) window.scrollTo({ top: 0 })
  }, [])

  const close = useCallback(() => {
    setSelected(null)
    // the list is hidden while something is open: wait for it to be back before focusing it
    requestAnimationFrame(() => returnFocus.current?.focus({ preventScroll: true }))
  }, [])

  useEffect(() => {
    const host = stageRef.current
    if (!host) return
    let cancelled = false
    let scene: DeskScene | null = null
    // A pre-rendered poster of the room paints at once. The live scene replaces it
    // as soon as the visitor moves, touches or scrolls (or after a few seconds),
    // so building it never competes with the first paint.
    const light = matchMedia('(pointer: coarse)').matches || window.innerWidth < 760
    const whenIdle = () =>
      new Promise<void>((resolve) => {
        if (POSTER_MODE) return resolve()
        let done = false
        const events = ['pointermove', 'pointerdown', 'touchstart', 'scroll', 'keydown', 'wheel']
        const go = () => {
          if (done) return
          done = true
          events.forEach((ev) => window.removeEventListener(ev, go))
          resolve()
        }
        const idle = () => {
          events.forEach((ev) => window.addEventListener(ev, go, { once: true, passive: true }))
          window.setTimeout(go, light ? 3000 : 1200)
        }
        if (document.readyState === 'complete') idle()
        else window.addEventListener('load', idle, { once: true })
      })
    whenIdle()
      .then(() => (cancelled ? Promise.reject(new Error('cancelled')) : import('../scene/desk')))
      .then(async ({ DeskScene, webglAvailable }) => {
        if (cancelled) return
        if (!webglAvailable()) return setFlat(true) // the poster stays
        scene = new DeskScene(host, {
          reducedMotion: reduced || POSTER_MODE,
          dark: themeRef.current === 'dark',
          hour: POSTER_MODE ? (themeRef.current === 'dark' ? 21 : 13) : beirutParts(new Date()).hour,
          onSelect: select,
          onHover: (id, x, y) => setTip(id ? { id, x, y } : null),
        })
        sceneRef.current = scene
        await scene.start()
        if (!cancelled) requestAnimationFrame(() => setReady(true))
      })
      .catch((e: Error) => {
        // the poster stays; the list, cards and terminal all work without the scene
        if (cancelled || e?.message === 'cancelled') return
        setFlat(true)
        console.warn('room scene unavailable', e)
      })
    return () => {
      cancelled = true
      scene?.dispose()
      sceneRef.current = null
      setReady(false)
    }
  }, [reduced, select])

  useEffect(() => {
    if (!POSTER_MODE) sceneRef.current?.setHour(hour)
  }, [hour])

  useEffect(() => {
    sceneRef.current?.setDark(theme === 'dark')
  }, [theme])

  useEffect(() => {
    sceneRef.current?.setStill(reduced || paused || POSTER_MODE)
  }, [reduced, paused, ready])

  // fly the camera to whatever is open; leave room for the card beside or under it
  useEffect(() => {
    const narrow = matchMedia('(max-width: 760px)').matches
    const panel = isCardSpot(selected) ? (narrow ? 'bottom' : 'right') : null
    sceneRef.current?.focusOn(selected, panel)
    sceneRef.current?.attachScreen(termRef.current)
  }, [selected, ready])

  const onLines = useCallback((lines: Line[]) => {
    sceneRef.current?.showOnScreen(lines.map((l) => ({ p: l.kind === 'in', t: l.text })))
  }, [])

  const R = t.room
  // the name drifts against the pointer, so the room reads as standing in front of it
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType === 'touch' || paused) return
    e.currentTarget.style.setProperty('--px', (e.clientX / window.innerWidth - 0.5).toFixed(3))
    e.currentTarget.style.setProperty('--py', (e.clientY / window.innerHeight - 0.5).toFixed(3))
  }

  return (
    <header className={selected ? 'hero is-open' : 'hero'} id="top" onPointerMove={onPointerMove}>
      <h1 className="hero-name" lang={lang} translate="no">
        <span className="hero-word">{t.hero.name[0]}</span> <span className="hero-word">{t.hero.name[1]}</span>
        <span className="visually-hidden">{t.hero.hiddenRole}</span>
      </h1>

      <div className={ready ? 'hero-stage is-ready' : 'hero-stage'} data-cursor={tip && !selected ? `${R.names[tip.id]}: ${R.verbs[tip.id]}` : undefined}>
        {!POSTER_MODE && <div className="hero-poster" aria-hidden="true" />}
        <div ref={stageRef} className="hero-canvas" role="img" aria-label={t.hero.sceneLabel} />
        {/* the cursor carries this label; it is off under reduced motion */}
        {tip && !selected && reduced && (
          <p className="room-tip" style={{ left: 0, top: 0, transform: `translate(${tip.x + 28}px, ${tip.y + 26}px)` }} aria-hidden="true" dir="auto">
            <strong>{R.names[tip.id]}</strong> {R.verbs[tip.id]}
          </p>
        )}
        {selected === 'monitor' && <Terminal onClose={close} onLines={onLines} screenRef={termRef} live={ready || flat} flat={flat} />}
        {isCardSpot(selected) && <RoomCard id={selected} now={now} onClose={close} onGo={(id) => setSelected(id)} />}
      </div>

      <div className="hero-pitch">
        <p className="hero-lead">{t.hero.lead}</p>
        <div className="hero-actions">
          <a className="btn hero-cta" href="#contact">
            {t.hero.cta}
          </a>
          <button type="button" className="link-quiet" onClick={() => select('monitor')}>
            {t.hero.terminal}
          </button>
        </div>
      </div>

      <div className="hero-room">
        <p className="hero-clock">
          <span className={`dot dot-${phase}`} aria-hidden="true" />
          {t.hero.beirut(label, t.hero.phases[phase])}
        </p>
        <nav className="room-list" aria-label={R.listLabel}>
          <ul>
            {LIST.map((id) => (
              <li key={id}>
                <button
                  type="button"
                  aria-expanded={selected === id}
                  aria-haspopup={id === 'monitor' ? undefined : 'dialog'}
                  onClick={() => (selected === id ? close() : select(id))}
                >
                  {R.names[id]}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="room-foot">
          <p className="room-hint">{R.hint}</p>
          {!(hydrated && reduced) && (
            <button
              type="button"
              className="room-pause"
              style={{ visibility: ready ? undefined : 'hidden' }}
              onClick={() => setPaused((p) => !p)}
            >
              {paused ? R.play : R.pause}
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
