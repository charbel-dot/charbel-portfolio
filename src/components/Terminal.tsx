import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type MouseEvent, type Ref } from 'react'
import { useLang } from '../lib/lang-context'
import { beirutParts } from '../lib/hooks'
import { mailto, whatsapp } from '../content'

export type Line = { id: number; kind: 'in' | 'out'; text: string }

let lineId = 0
const line = (kind: Line['kind'], text: string): Line => ({ id: ++lineId, kind, text })

/** Kept while the page is open, so sitting down again picks up where the visitor left. */
let session: Line[] | null = null

type Props = {
  onClose: () => void
  onLines: (lines: Line[]) => void
  screenRef: Ref<HTMLElement>
  /** Nothing to wait for: the scene is up, or there will not be one. */
  live: boolean
  /** No 3D scene: the terminal lies flat over the picture of the room. */
  flat: boolean
}

/** The live thing: a real terminal, laid onto the glass of the monitor in the room. */
export default function Terminal({ onClose, onLines, screenRef, live, flat }: Props) {
  const { t, lang } = useLang()
  const T = t.terminal
  const [lines, setLines] = useState<Line[]>(() => session ?? T.welcome.map((text) => line('out', text)))
  const [value, setValue] = useState('')
  // command history is only read in key handlers, so it lives in refs
  const history = useRef<string[]>([])
  const hIndex = useRef(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    returnFocus.current = document.activeElement as HTMLElement
    return () => returnFocus.current?.focus?.({ preventScroll: true })
  }, [])
  useEffect(() => {
    if (!live) return
    const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 350)
    return () => window.clearTimeout(id)
  }, [live])

  useEffect(() => {
    bodyRef.current?.scrollTo({ top: bodyRef.current.scrollHeight })
    session = lines
    onLines(lines)
  }, [lines, onLines])

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const out = (texts: string[]) => texts.map((text) => line('out', text))

  const goTo = (id: string) => {
    onClose()
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 250)
  }

  const run = (raw: string) => {
    const cmd = raw.trim()
    const name = cmd.toLowerCase().split(/\s+/)[0]
    const echo = line('in', cmd)
    if (!cmd) return setLines((l) => [...l, echo])
    history.current = [cmd, ...history.current].slice(0, 30)
    hIndex.current = -1
    switch (name) {
      case 'help':
      case 'ls':
        return setLines((l) => [...l, echo, ...out(T.help)])
      case 'whoami':
        return setLines((l) => [...l, echo, ...out(T.whoami)])
      case 'status':
        return setLines((l) => [...l, echo, ...out(T.status)])
      case 'about':
        return setLines((l) => [...l, echo, ...out(T.about)])
      case 'contact':
        return setLines((l) => [...l, echo, ...out(T.contact)])
      case 'time':
      case 'date':
        return setLines((l) => [...l, echo, ...out(T.time(beirutParts(new Date()).label))])
      case 'clear':
        return setLines([])
      case 'exit':
      case 'quit':
        return onClose()
      case 'sudo':
        return setLines((l) => [...l, echo, ...out(T.sudo)])
      case 'hire':
        setLines((l) => [...l, echo, ...out(T.hire)])
        window.location.href = mailto(t.contact.mailSubject)
        return
      case 'whatsapp':
        window.open(whatsapp(t.contact.waText), '_blank', 'noopener')
        return setLines((l) => [...l, echo])
      case 'services':
      case 'work':
        setLines((l) => [...l, echo, ...out([T.opening(name)])])
        return goTo(name)
      default:
        return setLines((l) => [...l, echo, line('out', T.unknown(name))])
    }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    run(value)
    setValue('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const h = history.current
    if (e.key === 'ArrowUp' && h.length) {
      e.preventDefault()
      const i = Math.min(hIndex.current + 1, h.length - 1)
      hIndex.current = i
      setValue(h[i])
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      const i = Math.max(-1, hIndex.current - 1)
      hIndex.current = i
      setValue(i >= 0 ? h[i] : '')
    } else if (e.key === 'Tab') {
      const opts = ['help', 'whoami', 'services', 'work', 'about', 'contact', 'status', 'time', 'hire', 'whatsapp', 'clear', 'exit']
      const m = opts.filter((o) => o.startsWith(value.toLowerCase()))
      if (value && m.length === 1) {
        e.preventDefault()
        setValue(m[0])
      }
    }
  }

  // a click anywhere on the glass goes to the prompt, unless it was selecting text
  const toPrompt = (e: MouseEvent) => {
    if (e.target !== inputRef.current && !getSelection()?.toString()) inputRef.current?.focus({ preventScroll: true })
  }

  const chips = ['whoami', 'services', 'work', 'contact', 'hire', 'whatsapp']

  return (
    <>
      <section ref={screenRef} className={flat ? 'term is-flat' : 'term'} aria-label={T.title} translate="no" dir="ltr" onClick={toPrompt}>
        <p className="term-bar">
          <i />
          <i />
          <i />
          charbel@dev: ~
        </p>
        <div className="term-body" ref={bodyRef} aria-live="polite">
          {lines.map((l) => (
            <pre key={l.id} className={l.kind === 'in' ? 'term-in' : 'term-out'} dir={l.kind === 'out' && lang === 'ar' ? 'auto' : 'ltr'}>
              <code>
                {l.kind === 'in' && <span className="term-prompt">$ </span>}
                {l.text}
              </code>
            </pre>
          ))}
          <form onSubmit={submit} className="term-form">
            <label className="term-prompt" htmlFor="term-input">
              $
            </label>
            <input
              id="term-input"
              ref={inputRef}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={onKeyDown}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="send"
              aria-label={T.inputLabel}
              placeholder={T.placeholder}
            />
          </form>
        </div>
      </section>
      <div className="term-hud" dir="ltr">
        {chips.map((c) => (
          <button key={c} type="button" onClick={() => run(c)}>
            {c}
          </button>
        ))}
        <button type="button" className="term-leave" onClick={onClose}>
          {T.close}
        </button>
      </div>
    </>
  )
}
