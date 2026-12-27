import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../lib/hooks'

const LEAN = '.btn, .work-link, .nav-theme, .contact-go'
const LIT = '.work-stage, .contact-row'
const TAIL = 12
const DROP = 16
const LENS = 92

/** Dark or light behind this element? Decides whether the drop is ink or mint. */
function onDark(el: Element | null) {
  if (el?.closest('.work-stage, img')) return true
  for (let e = el; e; e = e.parentElement) {
    const c = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)?.map(Number)
    if (c && (c[3] ?? 1) > 0.5) return c[0] * 0.3 + c[1] * 0.6 + c[2] * 0.1 < 110
  }
  return false
}

/**
 * One drop that says what a click will do. Loose, it trails the real cursor with a liquid
 * tail. Over a link or button it snaps round it as a frame; over anything with
 * `data-cursor` it opens into that label; over the work screens it is a lens; a press
 * sends out a ripple. It also hands its position to the page (`--cx`, `--cy`, lean).
 * Mouse only; the native cursor always stays.
 */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const root = ref.current
    if (!root || reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    const shape = root.querySelector<HTMLElement>('.cursor-shape')!
    const label = root.querySelector<HTMLElement>('.cursor-label')!
    const tail = Array.from(root.querySelectorAll<HTMLElement>('.cursor-tail'), (el) => ({ el, x: 0, y: 0 }))
    // the shape: centre, size, and the speed of its size (it settles like a drop)
    const s = { x: 0, y: 0, w: DROP, h: DROP, vw: 0, vh: 0 }
    let tx = 0, ty = 0, raf = 0, last = 0, awake = 0, seen = false, pressed = false
    let target: Element | null = null
    let leaning: HTMLElement | null = null
    let text = ''

    const frame = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000 || 0.016)
      last = now
      // a click may have taken away what the pointer was on
      if (target && !target.checkVisibility({ visibilityProperty: true })) aim(document.elementFromPoint(tx, ty))
      const lean = target?.closest<HTMLElement>(LEAN) ?? null
      if (leaning && leaning !== lean) leaning.style.translate = ''
      leaning = lean
      if (lean) {
        const r = lean.getBoundingClientRect()
        const clamp = (v: number) => Math.max(-8, Math.min(8, v * 0.2)).toFixed(1)
        lean.style.translate = `${clamp(tx - r.x - r.width / 2)}px ${clamp(ty - r.y - r.height / 2)}px`
      }
      const lit = target?.closest<HTMLElement>(LIT)
      if (lit) {
        const r = lit.getBoundingClientRect()
        lit.style.setProperty('--cx', `${tx - r.x}px`)
        lit.style.setProperty('--cy', `${ty - r.y}px`)
      }

      // what the drop should be right now
      const says = target?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? ''
      const control = says ? null : target?.closest('a, button, summary')
      const box = control?.getBoundingClientRect()
      let mode = 'drop'
      let gx = tx, gy = ty, gw = DROP, gh = DROP
      if (says) {
        mode = 'label'
        if (says !== text) label.textContent = text = says
        gw = label.offsetWidth
        gh = label.offsetHeight
        // below the pointer, on the side with room, so it never covers what it names
        const side = tx + gw + 32 > innerWidth ? -1 : 1
        gx = tx + side * (18 + gw / 2)
        gy = ty + (ty + gh + 40 > innerHeight ? -1 : 1) * (22 + gh / 2)
      } else if (box && box.height < 140) {
        mode = 'frame'
        gw = box.width + 16
        gh = box.height + 10
        // the frame leans a little towards the pointer
        gx = box.x + box.width / 2 + (tx - box.x - box.width / 2) * 0.06
        gy = box.y + box.height / 2 + (ty - box.y - box.height / 2) * 0.1
      } else if (target?.closest('.work-stage')) {
        mode = 'lens'
        gw = gh = LENS
      } else if (target?.closest('input, .term')) mode = 'text'
      root.dataset.mode = mode
      if (pressed) {
        gw *= 0.92
        gh *= 0.86
      }

      const ease = 1 - Math.exp((mode === 'drop' || mode === 'lens' ? -13 : -17) * dt)
      const dx = gx - s.x
      const dy = gy - s.y
      s.x += dx * ease
      s.y += dy * ease
      s.vw += ((gw - s.w) * 260 - s.vw * 24) * dt
      s.vh += ((gh - s.h) * 260 - s.vh * 24) * dt
      s.w = Math.max(4, s.w + s.vw * dt)
      s.h = Math.max(4, s.h + s.vh * dt)
      // only a drop stretches; one still shrinking back from a label stays level
      const speed = mode === 'drop' && s.w < DROP * 1.5 ? Math.min(0.9, Math.hypot(dx, dy) / 130) : 0
      const turn = speed > 0.02 ? ` rotate(${Math.atan2(dy, dx)}rad) scale(${1 + speed}, ${1 - speed * 0.4})` : ''
      shape.style.width = `${s.w}px`
      shape.style.height = `${s.h}px`
      shape.style.transform = `translate(${s.x - s.w / 2}px, ${s.y - s.h / 2}px)${turn}`

      // the tail: each bead follows the one before it, and hides inside the drop at rest
      let px = s.x, py = s.y
      tail.forEach((b, i) => {
        b.x += (px - b.x) * (1 - Math.exp(-60 * dt))
        b.y += (py - b.y) * (1 - Math.exp(-60 * dt))
        px = b.x
        py = b.y
        b.el.style.transform = `translate(${b.x}px, ${b.y}px) scale(${mode === 'drop' ? 1 - (i + 1) / (TAIL + 2) : 0})`
      })

      const busy = Math.abs(dx) + Math.abs(dy) + Math.abs(gw - s.w) + Math.abs(gh - s.h) > 0.3
      // labels can change a moment after the pointer stops, so linger before resting
      raf = busy || now - awake < 400 ? requestAnimationFrame(frame) : 0
    }
    const wake = () => {
      awake = performance.now()
      if (raf) return
      last = awake
      raf = requestAnimationFrame(frame)
    }
    const aim = (el: Element | null) => {
      if (el !== target) root.dataset.tone = onDark(el?.closest('a, button, summary')?.parentElement ?? el) ? 'mint' : 'ink'
      target = el
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = e.clientX
      ty = e.clientY
      aim(e.target as Element)
      if (!seen) {
        seen = true
        s.x = tx
        s.y = ty
        tail.forEach((b) => ((b.x = tx), (b.y = ty)))
      }
      root.classList.add('is-on')
      wake()
    }
    // the page moves under a still pointer
    const scroll = () => {
      if (!seen) return
      aim(document.elementFromPoint(tx, ty))
      wake()
    }
    const down = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      pressed = true
      wake()
      const ring = document.createElement('i')
      ring.className = 'cursor-ripple'
      ring.style.left = `${e.clientX}px`
      ring.style.top = `${e.clientY}px`
      root.append(ring)
      ring.addEventListener('animationend', () => ring.remove())
    }
    const up = () => {
      pressed = false
      wake()
    }
    const key = () => seen && wake()
    const leave = () => root.classList.remove('is-on')
    addEventListener('pointermove', move, { passive: true })
    addEventListener('scroll', scroll, { passive: true })
    addEventListener('pointerdown', down)
    addEventListener('pointerup', up)
    addEventListener('keyup', key)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('scroll', scroll)
      removeEventListener('pointerdown', down)
      removeEventListener('pointerup', up)
      removeEventListener('keyup', key)
      document.documentElement.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(raf)
      if (leaning) leaning.style.translate = ''
    }
  }, [reduced])

  return (
    <div className="cursor" ref={ref} aria-hidden="true">
      {Array.from({ length: TAIL }, (_, i) => (
        <i className="cursor-tail" key={i} />
      ))}
      <div className="cursor-shape">
        <span className="cursor-label" dir="auto" />
      </div>
    </div>
  )
}
