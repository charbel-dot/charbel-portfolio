import { useMemo, type ReactNode } from 'react'
import { COPY, type Lang } from '../content'
import { LangContext } from './lang-context'

/** Each language is its own page (/ and /ar/), so the language never changes in place. */
export function LangProvider({ lang, children }: { lang: Lang; children: ReactNode }) {
  const value = useMemo(() => ({ lang, t: COPY[lang] }), [lang])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
