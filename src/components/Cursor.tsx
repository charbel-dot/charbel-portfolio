import { useEffect, useRef } from 'react'
import { usePrefersReducedMotion } from '../lib/hooks'

const LEAN = '.btn, .work-link, .nav-theme, .contact-go'
const LIT = '.work-stage, .contact-row'

/**
 * A mint companion that trails the real cursor: it stretches with speed, opens into a
 * ring over anything clickable, and gives three things the pointer's position to play
 * with: buttons lean towards it, work screens light up under it, contact rows fill from it.
 * Mouse only; the native cursor always stays.
 */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = usePrefersReducedMotion()

  useEffect(() => {
    const el = ref.current
    if (!el || reduced || !matchMedia('(hover: hover) and (pointer: fine)').matches) return
    let x = 0, y = 0, tx = 0, ty = 0, raf = 0, seen = false
    let target: Element | null = null
    let leaning: HTMLElement | null = null

    const frame = () => {
      raf = 0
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
      const dx = tx - x
      const dy = ty - y
      x += dx * 0.2
      y += dy * 0.2
      const stretch = Math.min(0.7, Math.hypot(dx, dy) / 160)
      el.style.transform = `translate(${x}px, ${y}px) rotate(${Math.atan2(dy, dx)}rad) scale(${1 + stretch}, ${1 - stretch * 0.5})`
      // rest when it has caught up
      if (Math.abs(dx) + Math.abs(dy) > 0.2) raf = requestAnimationFrame(frame)
    }
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      tx = e.clientX
      ty = e.clientY
      target = e.target as Element
      if (!seen) {
        x = tx
        y = ty
        seen = true
      }
      el.classList.add('is-on')
      const over = target.closest?.('a, button, summary') || (target as HTMLElement).style?.cursor === 'pointer'
      el.classList.toggle('is-over', !!over)
      el.classList.toggle('is-text', !!target.closest?.('input'))
      wake()
    }
    const down = () => el.classList.add('is-down')
    const up = () => el.classList.remove('is-down')
    const leave = () => el.classList.remove('is-on')
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    document.documentElement.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.documentElement.removeEventListener('pointerleave', leave)
      cancelAnimationFrame(raf)
      if (leaning) leaning.style.translate = ''
    }
  }, [reduced])

  return (
    <div className="cursor" ref={ref} aria-hidden="true">
      <i />
    </div>
  )
}
