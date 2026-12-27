import { renderToString } from 'react-dom/server'
import App from './App'
import { COPY, type Lang } from './content'

/** Used by scripts/prerender.mjs at build time only. */
export const render = (lang: Lang) => ({ html: renderToString(<App lang={lang} />), meta: COPY[lang].meta })
