import type { Lang } from './content'
import { LangProvider } from './lib/i18n'
import { ThemeProvider } from './lib/theme'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Services from './components/Services'
import Work from './components/Work'
import About from './components/About'
import Contact from './components/Contact'
import Places from './components/Places'
import Footer from './components/Footer'
import Cursor from './components/Cursor'

export default function App({ lang }: { lang: Lang }) {
  return (
    <ThemeProvider>
      <LangProvider lang={lang}>
        <div className="page">
          <Nav />
          <Hero />
          <main id="main" tabIndex={-1}>
            <Services />
            <Work />
            <About />
            <Places />
            <Contact />
          </main>
        </div>
        <Footer />
        <Cursor />
      </LangProvider>
    </ThemeProvider>
  )
}
