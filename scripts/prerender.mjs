/**
 * Post-build: renders the page to HTML in both languages, so visitors, crawlers and
 * link previews get the real content before any script runs.
 *   dist/index.html     English
 *   dist/ar/index.html  Arabic
 */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { render } from '../dist-ssr/entry-server.js'

const template = readFileSync('dist/index.html', 'utf8')

/** Replace exactly one match, or fail the build: a silent miss would ship the wrong language. */
function swap(html, find, to) {
  const count = html.split(find).length - 1
  if (count !== 1) throw new Error(`prerender: expected one match for ${find}, found ${count}`)
  return html.replace(find, () => to)
}
const escape = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const withApp = (html, lang) => swap(html, '<div id="root"></div>', `<div id="root">${render(lang).html}</div>`)

const { title, description } = Object.fromEntries(Object.entries(render('ar').meta).map(([k, v]) => [k, escape(v)]))
const font = readdirSync('dist/assets').find((f) => /arabic-600.*\.woff2$/.test(f))
const url = 'https://charbelnasseh.dev/ar/'

let ar = swap(template, '<html lang="en" dir="ltr">', '<html lang="ar" dir="rtl">')
ar = swap(ar, /<title>[^<]*<\/title>/, `<title>${title}</title>`)
ar = swap(ar, /<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}" />`)
ar = swap(ar, /<link rel="preload" href="\/fonts\/switzer-600[^>]*>/, `<link rel="preload" href="/assets/${font}" as="font" type="font/woff2" crossorigin />`)
for (const [attr, key, value] of [
  ['name', 'description', description],
  ['property', 'og:url', url],
  ['property', 'og:title', title],
  ['property', 'og:description', description],
  ['property', 'og:locale', 'ar_LB'],
  ['property', 'og:locale:alternate', 'en_US'],
  ['name', 'twitter:title', title],
  ['name', 'twitter:description', description],
])
  ar = swap(ar, new RegExp(`<meta\\s+${attr}="${key}"[^>]*>`), `<meta ${attr}="${key}" content="${value}" />`)

mkdirSync('dist/ar', { recursive: true })
writeFileSync('dist/index.html', withApp(template, 'en'))
writeFileSync('dist/ar/index.html', withApp(ar, 'ar'))
console.log('prerendered / and /ar/')
