import { useCallback, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { ThemeContext, type Theme } from './theme-context'

const systemDark = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches

function stored(): Theme | null {
  try {
    const q = new URLSearchParams(location.search).get('theme')
    if (q === 'dark' || q === 'light') return q
    const v = localStorage.getItem('theme')
    return v === 'dark' || v === 'light' ? v : null
  } catch {
    return null
  }
}

const useThemeEffect = typeof document === 'undefined' ? useEffect : useLayoutEffect

/** Follows the system until the visitor picks; their pick is remembered. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState<Theme | null>(stored)
  const [sys, setSys] = useState<Theme>(() => (systemDark() ? 'dark' : 'light'))
  const theme = choice ?? sys

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)')
    const on = () => setSys(mq.matches ? 'dark' : 'light')
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  // layout effect: a view transition photographs the page right after the state is flushed
  useThemeEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#12302a' : '#a1ffcb')
  }, [theme])

  const toggle = useCallback((from: Element) => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    const root = document.documentElement
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const r = from.getBoundingClientRect()
      root.style.setProperty('--wx', `${r.x + r.width / 2}px`)
      root.style.setProperty('--wy', `${r.y + r.height / 2}px`)
      root.classList.add('theme-wipe')
      document
        .startViewTransition(() => flushSync(() => setChoice(next)))
        .finished.finally(() => root.classList.remove('theme-wipe'))
    } else setChoice(next)
    try {
      localStorage.setItem('theme', next)
    } catch {
      /* not remembered in private mode */
    }
  }, [theme])

  const value = useMemo(() => ({ theme, toggle }), [theme, toggle])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

