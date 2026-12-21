'use client'

import { useEffect, useRef, useState } from 'react'
import type { ProjectProps } from '../../project-data'
import { Icon } from '@/components/common/Icon'
import './atelier.css'

type Copy = { pl: string; en: string }
type Project = {
  id: string
  title: Copy
  category: 'residential' | 'interior' | 'cultural'
  location: Copy
  description: Copy
  image: string
  alt: Copy
  focus: string
  palette: { tone: string; label: Copy }[]
}
const photo = (name: string) => `/images/showcase/atelier-${name}`
const studies = [
  { id: 'setting', pl: 'Przestrzeń', en: 'Setting' },
  { id: 'detail', pl: 'Detal', en: 'Detail' },
  { id: 'palette', pl: 'Paleta barw', en: 'Colour palette' },
] as const
const projects: Project[] = [
  {
    id: '01',
    title: { pl: 'Dom między drzewami', en: 'House among trees' },
    category: 'residential',
    location: { pl: 'Studium / dom prywatny', en: 'Study / private house' },
    description: {
      pl: 'Dziedziniec, który zbiera światło. Kamień, woda i cień tworzą spokojny rytm codzienności.',
      en: 'A courtyard that gathers light. Stone, water and shadow give everyday life a quieter rhythm.',
    },
    image: photo('courtyard.jpg'),
    alt: {
      pl: 'Kamienny dziedziniec z drzewem oliwnym i taflą wody',
      en: 'A limestone courtyard with an olive tree and reflecting pool',
    },
    focus: '21% 60%',
    palette: [
      { tone: '#edd3aa', label: { pl: 'Piasek', en: 'Sand' } },
      { tone: '#bf8f63', label: { pl: 'Ochra', en: 'Ochre' } },
      { tone: '#5c6246', label: { pl: 'Oliwka', en: 'Olive' } },
    ],
  },
  {
    id: '02',
    title: { pl: 'Cisza wnętrza', en: 'The quiet interior' },
    category: 'interior',
    location: { pl: 'Studium / wnętrze', en: 'Study / interior' },
    description: {
      pl: 'Drewno i mineralna powierzchnia prowadzą wzrok ku krajobrazowi. Przestrzeń pozostawia miejsce na życie.',
      en: 'Timber and mineral surfaces draw the eye toward the landscape. The room leaves space for life.',
    },
    image: photo('interior.jpg'),
    alt: {
      pl: 'Zakrzywione drewniane schody przy wysokim oknie',
      en: 'A curved timber staircase beside a tall window',
    },
    focus: '76% 45%',
    palette: [
      { tone: '#ddd3c1', label: { pl: 'Len', en: 'Linen' } },
      { tone: '#ab825b', label: { pl: 'Dąb', en: 'Oak' } },
      { tone: '#55321c', label: { pl: 'Orzech', en: 'Walnut' } },
    ],
  },
  {
    id: '03',
    title: { pl: 'Pawilon nad wodą', en: 'Pavilion by the water' },
    category: 'cultural',
    location: { pl: 'Studium / pawilon', en: 'Study / pavilion' },
    description: {
      pl: 'Niewielki gest w szerokim krajobrazie. Ciemna bryła i jedno okno kadrują chwilę zatrzymania.',
      en: 'A small gesture in a wide landscape. A dark volume and one window frame a moment of stillness.',
    },
    image: photo('pavilion.jpg'),
    alt: {
      pl: 'Ciemny pawilon z dużym oknem przy brzegu jeziora',
      en: 'A dark lakeside pavilion with a single picture window',
    },
    focus: '40% 56%',
    palette: [
      { tone: '#b3bdc6', label: { pl: 'Mgła', en: 'Mist' } },
      { tone: '#716955', label: { pl: 'Turzyca', en: 'Sedge' } },
      { tone: '#292c30', label: { pl: 'Grafit', en: 'Graphite' } },
    ],
  },
  {
    id: '04',
    title: { pl: 'Światło i próg', en: 'Light & threshold' },
    category: 'residential',
    location: { pl: 'Studium / architektura', en: 'Study / architecture' },
    description: {
      pl: 'Otwarta i zamknięta przestrzeń spotykają się na granicy cienia. Architektura zaczyna się od odczucia.',
      en: 'Open and enclosed space meet at the edge of a shadow. Architecture begins with a feeling.',
    },
    image: photo('detail.webp'),
    alt: {
      pl: 'Biała fasada z asymetrycznymi oknami na tle nieba',
      en: 'A white facade with asymmetric glazing against the sky',
    },
    focus: '34% 50%',
    palette: [
      { tone: '#ece9df', label: { pl: 'Kreda', en: 'Chalk' } },
      { tone: '#649ac9', label: { pl: 'Błękit', en: 'Sky blue' } },
      { tone: '#344153', label: { pl: 'Łupek', en: 'Slate' } },
    ],
  },
]

export function AtelierSite({ locale, embedded = false }: ProjectProps) {
  const pl = locale === 'pl'
  const t = (value: Copy) => value[locale]
  const [coverIndex, setCoverIndex] = useState(0)
  const cover = projects[coverIndex]
  const turnPage = (delta: number) => setCoverIndex((index) => (index + delta + projects.length) % projects.length)
  const [filter, setFilter] = useState<'all' | Project['category']>('all')
  const [active, setActive] = useState<Project | null>(null)
  const [slide, setSlide] = useState(0)
  const study = studies[slide]
  const [menuOpen, setMenuOpen] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const visible = projects.filter((item) => filter === 'all' || item.category === filter)
  const openProject = (project: Project) => {
    setActive(project)
    setSlide(0)
  }
  const closeProject = () => dialog.current?.close()
  const step = (delta: number) => setSlide((current) => (current + delta + studies.length) % studies.length)
  useEffect(() => {
    if (active) dialog.current?.showModal()
  }, [active])
  const closeMenu = () => setMenuOpen(false)
  return (
    <div className="project-site atelier-site" id="top">
      <header
        className="at-header at-shell"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && menuOpen) {
            closeMenu()
            event.currentTarget.querySelector<HTMLButtonElement>('.at-menu-toggle')?.focus()
          }
        }}
      >
        <a className="at-brand" href="#top" onClick={closeMenu}>
          <svg viewBox="0 0 42 38" fill="currentColor" aria-hidden="true">
            <path d="M1 37 15.5 1h8L9 37zM13 37 27 2l4.4 11L22 37zM26 37l7-18 8 18z" />
          </svg>
          ATELIER
        </a>
        <button
          className="at-menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="atelier-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? (pl ? 'ZAMKNIJ' : 'CLOSE') : 'MENU'}
        </button>
        <nav
          id="atelier-navigation"
          className="at-nav"
          data-open={menuOpen}
          aria-label={pl ? 'Nawigacja główna' : 'Main navigation'}
        >
          <a href="#approach" onClick={closeMenu}>
            {pl ? 'Podejście' : 'Approach'}
          </a>
          <a href="#projects" onClick={closeMenu}>
            {pl ? 'Projekty' : 'Projects'}
          </a>
          <a href="#process" onClick={closeMenu}>
            {pl ? 'Proces' : 'Process'}
          </a>
          <a className="at-contact-link" href="#contact" onClick={closeMenu}>
            {pl ? 'Porozmawiajmy' : 'Let’s talk'} <Icon name="external" size={16} />
          </a>
        </nav>
      </header>
      <main>
        <section className="at-hero at-shell" aria-labelledby="at-hero-title">
          <div className="at-cover-copy">
            <span className="at-kicker">{pl ? 'Pracownia architektury' : 'Architecture practice'}</span>
            <h1 id="at-hero-title">
              {pl ? 'Forma' : 'Form'} <span>{pl ? 'i światło.' : '& light.'}</span>
            </h1>
            <p>
              {pl
                ? 'Projektujemy domy i wnętrza w rytmie naturalnego światła. Każdy projekt zaczynamy od miejsca.'
                : 'We design homes and interiors around natural light. Each project begins with the site.'}
            </p>
            <a className="at-index-link" href="#projects">
              {pl ? 'Wszystkie projekty' : 'All projects'} <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="at-drawing" aria-hidden="true">
            <svg viewBox="0 0 157 105" fill="none" stroke="currentColor">
              <path d="M1 100h155M14 4v100M143 4v100M1 8h155" strokeWidth=".6" strokeDasharray="3 4" />
              {Array.from({ length: 10 }, (_, i) => (
                <path
                  key={i}
                  d="M14 100V66a32 32 0 1 1 64 0v34Z"
                  transform={`translate(${i * 7.2} ${i * -2.8})`}
                />
              ))}
            </svg>
            <span>
              {pl ? 'Rys.' : 'Fig.'} 01 &nbsp; / &nbsp; {pl ? 'Łuk' : 'Arch'}
            </span>
          </div>
          <div className="at-plate">
            <button
              type="button"
              className="at-hero-visual"
              aria-haspopup="dialog"
              aria-label={`${pl ? 'Zobacz galerię' : 'View gallery'} · ${t(cover.title)}`}
              onClick={() => openProject(cover)}
            >
              <img key={cover.id} src={cover.image} alt={t(cover.alt)} fetchPriority="high" />
              <span aria-hidden="true">
                <Icon name="external" size={24} />
              </span>
            </button>
            <div className="at-legend">
              <div aria-live="polite" aria-atomic="true">
                <span>
                  {cover.id} / {String(projects.length).padStart(2, '0')}
                </span>
                <strong>{t(cover.title)}</strong>
              </div>
              <button
                type="button"
                onClick={() => turnPage(-1)}
                aria-label={pl ? 'Poprzedni projekt' : 'Previous project'}
              >
                ←
              </button>
              <button
                type="button"
                onClick={() => turnPage(1)}
                aria-label={pl ? 'Następny projekt' : 'Next project'}
              >
                →
              </button>
            </div>
          </div>
        </section>
        <section className="at-intro at-shell" id="approach">
          <span className="at-kicker">02 / {pl ? 'Nasza perspektywa' : 'Our perspective'}</span>
          <div>
            <h2>
              {pl ? (
                <>
                  Nie wypełniamy przestrzeni. <em>Pozwalamy jej oddychać.</em>
                </>
              ) : (
                <>
                  We don’t fill space. <em>We let it breathe.</em>
                </>
              )}
            </h2>
            <p>
              {pl
                ? 'Po pierwszym wrażeniu zostają z nami ciężar materiału pod dłonią, cień przesuwający się po ścianie, widok, do którego się wraca. Każde studium zaczyna się od uważnego patrzenia.'
                : 'After a first visit, we remember the weight of a material beneath our hands, a shadow moving across a wall and a view we return to. Every study begins with close observation.'}
            </p>
          </div>
        </section>
        <section className="at-shell" id="projects" aria-labelledby="at-project-heading">
          <div className="at-rule at-section-head">
            <h2 id="at-project-heading">
              {pl ? 'Wybrane studia' : 'Selected studies'}
              <span style={{ color: 'var(--at-accent)' }}>.</span>
            </h2>
            <p>
              {pl
                ? 'Zbiór wizualnych idei o przestrzeni, relacji i świetle. Otwórz projekt, by zobaczyć galerię.'
                : 'A collection of visual ideas about space, connection and light. Open a study to explore its gallery.'}
            </p>
          </div>
          <div className="at-filters" role="group" aria-label={pl ? 'Filtruj projekty' : 'Filter projects'}>
            {(['all', 'residential', 'interior', 'cultural'] as const).map((key) => (
              <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {
                  {
                    all: pl ? 'Wszystkie' : 'All',
                    residential: pl ? 'Domy' : 'Homes',
                    interior: pl ? 'Wnętrza' : 'Interiors',
                    cultural: pl ? 'Pawilony' : 'Pavilions',
                  }[key]
                }
              </button>
            ))}
          </div>
          <div className="at-project-grid">
            {visible.map((project) => (
              <article className="at-project-card" key={project.id}>
                <button
                  type="button"
                  onClick={() => openProject(project)}
                  aria-label={`${pl ? 'Otwórz projekt' : 'Open study'}: ${t(project.title)}`}
                >
                  <div className="at-project-image">
                    <img src={project.image} alt={t(project.alt)} loading="lazy" />
                    <span aria-hidden="true">
                      <Icon name="external" size={24} />
                    </span>
                  </div>
                  <div className="at-project-meta">
                    <h3>{t(project.title)}</h3>
                    <span>
                      {project.id}
                      <br />
                      <span>{t(project.location)}</span>
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        </section>
        <section className="at-material">
          <div className="at-shell at-material-grid">
            <div className="at-material-copy">
              <span className="at-number">03 / {pl ? 'Materia' : 'Material'}</span>
              <h2>{pl ? 'Materia pamięta światło.' : 'Material remembers light.'}</h2>
              <p>
                {pl
                  ? 'Nie wybieramy faktur z katalogu. Interesuje nas, jak kamień nabiera patyny, jak drewno pracuje z porami roku i jak prosta powierzchnia ożywa o konkretnej godzinie.'
                  : 'We don’t choose textures from a catalogue. We are drawn to the way stone takes on a patina, timber responds to the seasons, and a simple surface comes alive at a particular hour.'}
              </p>
            </div>
            <div className="at-material-image">
              <img
                src={photo('interior.jpg')}
                alt={
                  pl
                    ? 'Wnętrze z drewnianymi schodami i światłem wpadającym przez okno'
                    : 'Timber interior with daylight entering through a tall window'
                }
                loading="lazy"
              />
            </div>
          </div>
        </section>
        <section className="at-process at-shell" id="process">
          <div className="at-process-head">
            <h2>
              {pl ? (
                <>
                  Od spojrzenia
                  <br />
                  do miejsca.
                </>
              ) : (
                <>
                  From seeing
                  <br />
                  to being.
                </>
              )}
            </h2>
            <p>
              {pl
                ? 'Dobry projekt nie zaczyna się od odpowiedzi. Zaczyna się od pytań o miejsce, rytm dnia i ludzi, którzy będą w nim żyć.'
                : 'A good project does not begin with an answer. It starts with questions about the site, the rhythm of a day, and the people who will live there.'}
            </p>
          </div>
          <div className="at-process-list">
            <article>
              <span>01 / {pl ? 'OBSERWACJA' : 'OBSERVATION'}</span>
              <h3>{pl ? 'Słuchamy miejsca' : 'Listen to the place'}</h3>
              <p>
                {pl
                  ? 'Światło, kontekst i codzienne rytuały budują pierwszy szkic.'
                  : 'Light, context and daily rituals make the first sketch.'}
              </p>
            </article>
            <article>
              <span>02 / {pl ? 'REDUKCJA' : 'REDUCTION'}</span>
              <h3>{pl ? 'Szukamy istoty' : 'Find the essence'}</h3>
              <p>
                {pl
                  ? 'Odejmujemy to, co zbędne, aż proporcje zaczynają mówić same.'
                  : 'We take away the unnecessary until proportion speaks for itself.'}
              </p>
            </article>
            <article>
              <span>03 / {pl ? 'DOŚWIADCZENIE' : 'EXPERIENCE'}</span>
              <h3>{pl ? 'Myślimy o życiu' : 'Make room for life'}</h3>
              <p>
                {pl
                  ? 'Projekt nabiera sensu dopiero wtedy, gdy ktoś może poczuć się w nim u siebie.'
                  : 'A space comes into its own when someone can feel at home in it.'}
              </p>
            </article>
          </div>
        </section>
        <section className="at-statement">
          <div className="at-shell">
            <span className="at-kicker">04 / {pl ? 'Jedna myśl' : 'One thought'}</span>
            <p>
              {pl
                ? 'O wartości przestrzeni decyduje to, co się w niej wydarzy.'
                : 'The most important part of a space is what happens within it.'}
            </p>
          </div>
        </section>
      </main>
      <footer className="at-footer at-shell" id="contact">
        <span className="at-kicker">05 / {pl ? 'Następny rozdział' : 'The next chapter'}</span>
        <h2>{pl ? 'Zacznijmy od rozmowy.' : 'Let’s begin with a conversation.'}</h2>
        <a className="at-mail" href={pl ? '/#contact' : '/en#contact'} target={embedded ? '_top' : undefined}>
          {pl ? 'Poznaj studio CodeMaster' : 'Meet CodeMaster studio'} <Icon name="external" size={26} />
        </a>
        <div className="at-footer-bottom">
          <span>ATELIER — {pl ? 'AUTORSKIE STUDIUM CYFROWE' : 'AN AUTHORED DIGITAL STUDY'}</span>
          <a href="#top">{pl ? 'WRÓĆ NA GÓRĘ ↑' : 'BACK TO TOP ↑'}</a>
        </div>
      </footer>
      <dialog
        ref={dialog}
        className="at-dialog"
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault()
            step(event.key === 'ArrowLeft' ? -1 : 1)
          }
        }}
        onClose={() => setActive(null)}
        aria-label={active ? t(active.title) : undefined}
      >
        {active && (
          <>
            <div className="at-dialog-top">
              <span className="at-kicker">
                {active.id} / {t(active.location)}
              </span>
              <button type="button" onClick={closeProject} aria-label={pl ? 'Zamknij galerię' : 'Close gallery'}>
                ×
              </button>
            </div>
            <div className="at-dialog-image" data-study={study.id}>
              <div className="at-study-view" key={study.id}>
                <img src={active.image} style={{ transformOrigin: active.focus }} alt={t(active.alt)} />
              </div>
              {study.id === 'palette' && (
                <div className="at-palette">
                  {active.palette.map(({ tone, label }) => (
                    <div key={tone}>
                      <span style={{ background: tone }} aria-hidden="true" />
                      {t(label)}
                    </div>
                  ))}
                </div>
              )}
              <div className="at-gallery-controls">
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={pl ? 'Poprzednie zdjęcie' : 'Previous image'}
                >
                  ←
                </button>
                <button type="button" onClick={() => step(1)} aria-label={pl ? 'Następne zdjęcie' : 'Next image'}>
                  →
                </button>
              </div>
            </div>
            <div className="at-dialog-copy">
              <div>
                <span className="at-kicker">{t(study)}</span>
                <h2>{t(active.title)}</h2>
                <span className="at-gallery-count" aria-live="polite">
                  {String(slide + 1).padStart(2, '0')} / {String(studies.length).padStart(2, '0')}
                </span>
              </div>
              <p>{t(active.description)}</p>
            </div>
          </>
        )}
      </dialog>
    </div>
  )
}
