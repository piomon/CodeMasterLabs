'use client'

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Locale } from '@/types/site'
import { useMotion } from '../animation/MotionProvider'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { Icon } from '../common/Icon'
import { DeviceViewport } from './DeviceViewport'
import { SHOWCASE_PROJECTS, projectSource, projectUrl, type ProjectId } from './project-data'
import './showcase.css'
import './device-finish.css'

type Screen = 'phone' | 'laptop'
type FrameProps = {
  id: ProjectId
  locale: Locale
  screen: Screen
  active: boolean
  paused: boolean
  onActivate: (screen: Screen | null) => void
}

function ProjectFrame({ id, locale, screen, active, paused, onActivate }: FrameProps) {
  const [loaded, setLoaded] = useState(false)
  const frame = useRef<HTMLIFrameElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const project = SHOWCASE_PROJECTS.find((item) => item.id === id)!
  const pl = locale === 'pl'
  const mobile = screen === 'phone'
  const deviceName = mobile
    ? pl
      ? 'widok telefonu'
      : 'mobile website'
    : pl
      ? 'widok komputerowy'
      : 'desktop website'
  const title = `${project.name} — ${deviceName}`

  // A hydrated preview can be used before the rest of the gallery loads.
  useEffect(() => {
    const child = frame.current
    if (!child) return
    const ready = () => setLoaded(true)
    child.addEventListener('cm:preview-ready', ready)
    return () => child.removeEventListener('cm:preview-ready', ready)
  }, [])

  useEffect(() => {
    const child = frame.current
    const doc = child?.contentDocument
    if (!active || !loaded || !child || !doc) return
    child.focus({ preventScroll: true })
    const exit = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented || doc.querySelector('dialog[open]')) return
      onActivate(null)
      requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }))
    }
    doc.addEventListener('keydown', exit)
    return () => doc.removeEventListener('keydown', exit)
  }, [active, loaded, onActivate])

  return (
    <div className="project-frame" data-interactive={active}>
      <iframe
        ref={frame}
        data-motion={paused ? 'off' : 'on'}
        src={projectUrl(id, locale, true)}
        title={title}
        inert={!active}
        onLoad={() => setLoaded(true)}
      />
      {!loaded && (
        <div className="project-frame-loading" role="status">
          <strong>{project.name}</strong>
          <span>{pl ? 'Ładowanie projektu…' : 'Loading project…'}</span>
        </div>
      )}
      {!active && loaded && (
        <button
          ref={trigger}
          className="project-frame-start"
          aria-label={`${pl ? 'Uruchom' : 'Activate'} ${title}`}
          onClick={() => onActivate(screen)}
        >
          <span>
            <Icon name="play" size={22} />
            {pl ? 'Uruchom podgląd' : 'Try the preview'}
          </span>
        </button>
      )}
    </div>
  )
}

const count = SHOWCASE_PROJECTS.length
const serial = (value: number) => String(value).padStart(2, '0')
const rotationMs = 10000

export function ProjectShowcase({ locale, children }: { locale: Locale; children?: ReactNode }) {
  const pl = locale === 'pl'
  const [selected, setSelected] = useState<ProjectId>('atelier')
  const [mode, setMode] = useState<'preview' | 'code'>('preview')
  const [screen, setScreen] = useState<Screen>('phone')
  const [active, setActive] = useState<Screen | null>(null)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'error'>('idle')
  const [hydrated, setHydrated] = useState(false)
  const [near, setNear] = useState(false)
  const [inView, setInView] = useState(false)
  const [manual, setManual] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [single, setSingle] = useState(false)
  const stage = useRef<HTMLDivElement>(null)
  const { paused } = useMotion()
  const prefersReduced = useReducedMotion()
  const motionOff = paused || prefersReduced
  const showingCode = mode === 'code'
  const autoplay = !motionOff && !manual && !showingCode && !active
  const running = inView && !hidden && autoplay
  const project = SHOWCASE_PROJECTS.find((item) => item.id === selected)!
  const index = SHOWCASE_PROJECTS.indexOf(project)

  useEffect(() => {
    setHydrated(true)
    const element = stage.current
    if (!element) return
    const narrow = window.matchMedia('(max-width: 700px)')
    const updateWidth = () => {
      setSingle(narrow.matches)
      setActive(null)
    }
    const visibility = () => setHidden(document.hidden)
    visibility()
    updateWidth()
    narrow.addEventListener('change', updateWidth)
    document.addEventListener('visibilitychange', visibility)
    // Defer both demo applications until the viewer approaches the viewport.
    const preload = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true)
          preload.disconnect()
        }
      },
      { rootMargin: '350px' },
    )
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = Boolean(entry && entry.intersectionRatio >= 0.12)
        setInView(visible)
        if (!visible) setActive(null)
      },
      { threshold: 0.12 },
    )
    preload.observe(element)
    observer.observe(element.querySelector('.device-viewport') ?? element)
    return () => {
      preload.disconnect()
      observer.disconnect()
      narrow.removeEventListener('change', updateWidth)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])

  useEffect(() => {
    if (!running) return
    const timer = window.setTimeout(() => {
      setSelected(SHOWCASE_PROJECTS[(index + 1) % count].id)
      setCopyState('idle')
    }, rotationMs)
    return () => window.clearTimeout(timer)
  }, [index, running])

  const activate = useCallback((device: Screen | null) => {
    setManual(true)
    setActive(device)
  }, [])

  function choose(id: ProjectId) {
    setManual(true)
    setActive(null)
    setSelected(id)
    setCopyState('idle')
  }
  function changeView(next: 'preview' | 'code') {
    setManual(true)
    setActive(null)
    setMode(next)
    setCopyState('idle')
  }
  function changeScreen(next: Screen) {
    changeView('preview')
    setScreen(next)
  }
  const source = projectSource(project, locale)
  async function copy() {
    try {
      await navigator.clipboard.writeText(source)
      setCopyState('copied')
    } catch {
      setCopyState('error')
    }
  }

  const visibleScreen = showingCode ? 'laptop' : screen
  const preview = (device: Screen) =>
    near && (
      <ProjectFrame
        key={selected}
        id={selected}
        locale={locale}
        screen={device}
        active={active === device}
        onActivate={activate}
        paused={
          motionOff ||
          hidden ||
          !inView ||
          (showingCode && device === 'laptop') ||
          (single && device !== visibleScreen)
        }
      />
    )
  const desktop = (
    <div className="showcase-browser">
      <div className="showcase-browser-bar" onFocus={() => setManual(true)}>
        <span className="browser-traffic" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <label>
          <span className="sr-only">
            {pl ? 'Projekt na ekranie laptopa' : 'Project on the laptop screen'}
          </span>
          <select
            value={selected}
            onChange={(event) => choose(event.target.value as ProjectId)}
            disabled={!hydrated}
          >
            {SHOWCASE_PROJECTS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} / {item.sector[locale]}
              </option>
            ))}
          </select>
        </label>
        <span className="browser-mode">
          <button onClick={() => changeView('preview')} aria-pressed={!showingCode} disabled={!hydrated}>
            {pl ? 'Podgląd' : 'Preview'}
          </button>
          <button onClick={() => changeView('code')} aria-pressed={showingCode} disabled={!hydrated}>
            {'</>'} {pl ? 'Kod' : 'Code'}
          </button>
        </span>
      </div>
      <div className="showcase-browser-page" hidden={showingCode}>
        {preview('laptop')}
      </div>
      {showingCode && (
        <div className="showcase-code" tabIndex={0}>
          <div className="code-file">
            <span>project-data.ts</span>
            <button className="code-copy" onClick={copy}>
              {copyState === 'copied'
                ? pl
                  ? 'Skopiowano'
                  : 'Copied'
                : pl
                  ? 'Kopiuj fragment'
                  : 'Copy snippet'}
            </button>
          </div>
          <pre>
            <code>
              {source.split('\n').map((line, i) => (
                <span
                  className={`code-line${line.trim().startsWith('//') ? ' comment' : /^(import|export|const)/.test(line) ? ' declaration' : ''}`}
                  key={i}
                >
                  <span aria-hidden="true">{serial(i + 1)}</span>
                  {line || ' '}
                </span>
              ))}
            </code>
          </pre>
          <p className="code-copy-status" role="status">
            {copyState === 'error'
              ? pl
                ? 'Schowek jest niedostępny. Zaznacz tekst i skopiuj ręcznie.'
                : 'Clipboard unavailable. Select the text and copy it manually.'
              : copyState === 'copied'
                ? pl
                  ? 'Fragment znajduje się w schowku.'
                  : 'The snippet is in your clipboard.'
                : ''}
          </p>
        </div>
      )}
    </div>
  )

  return (
    <section
      className="project-showcase"
      id="product"
      aria-labelledby="showcase-heading"
      data-project={selected}
      data-project-autoplay={autoplay ? 'on' : 'off'}
      data-screen={visibleScreen}
      data-view={mode}
      style={{ '--project-accent': project.accent, '--rotation': `${rotationMs}ms` } as CSSProperties}
    >
      <span className="home-anchor" id="work" aria-hidden="true" />
      <div className="showcase-heading container">
        <div>
          <p className="eyebrow">01 / {pl ? 'REALIZACJE' : 'SELECTED WORK'}</p>
          <h2 id="showcase-heading">
            {pl ? 'Różne marki.' : 'Different brands.'}
            <br />
            <em>{pl ? 'Każda po swojemu.' : 'Each with its own voice.'}</em>
          </h2>
        </div>
        <p>
          {pl
            ? 'Sześć interaktywnych projektów demonstracyjnych. Wybierz markę i kliknij ekran, żeby przetestować stronę na laptopie lub telefonie.'
            : 'Six interactive concept projects. Choose a brand and click a screen to try the site on a laptop or phone.'}
        </p>
      </div>

      <noscript>
        <ul className="showcase-links container">
          {SHOWCASE_PROJECTS.map((item) => (
            <li key={item.id}>
              <a href={projectUrl(item.id, locale)}>{item.name}</a>
            </li>
          ))}
        </ul>
      </noscript>
      <div className="showcase-studio container" ref={stage}>
        <div
          className="showcase-select"
          role="group"
          aria-label={pl ? 'Wybór realizacji' : 'Choose a project'}
        >
          {SHOWCASE_PROJECTS.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item.id === selected}
              disabled={!hydrated}
              onFocus={() => setManual(true)}
              onClick={() => choose(item.id)}
            >
              <span className="showcase-project-number">{serial(i + 1)}</span>
              <strong>{item.name}</strong>
              <span className="showcase-project-sector">{item.sector[locale]}</span>
              {item.id === selected && running && <span className="showcase-progress" aria-hidden="true" />}
            </button>
          ))}
        </div>
        <div className="showcase-screen-choice" role="group" aria-label={pl ? 'Urządzenie' : 'Device'}>
          <button
            aria-pressed={visibleScreen === 'phone'}
            onClick={() => changeScreen('phone')}
            disabled={!hydrated}
          >
            {pl ? 'Telefon' : 'Phone'}
          </button>
          <button
            aria-pressed={visibleScreen === 'laptop'}
            onClick={() => changeScreen('laptop')}
            disabled={!hydrated}
          >
            Laptop
          </button>
        </div>
        <DeviceViewport locale={locale} desktop={desktop} mobile={preview('phone')} />
        <div className="showcase-playback">
          <button
            disabled={!hydrated}
            aria-label={pl ? 'Poprzedni projekt' : 'Previous project'}
            onClick={() => choose(SHOWCASE_PROJECTS[(index - 1 + count) % count].id)}
          >
            <Icon name="arrow" size={19} style={{ transform: 'rotate(180deg)' }} />
          </button>
          <span>
            {serial(index + 1)} <span>/ {serial(count)}</span>
          </span>
          <button
            disabled={!hydrated}
            aria-label={pl ? 'Następny projekt' : 'Next project'}
            onClick={() => choose(SHOWCASE_PROJECTS[(index + 1) % count].id)}
          >
            <Icon name="arrow" size={19} />
          </button>
          {!motionOff && !showingCode && (
            <button
              disabled={!hydrated}
              className="showcase-motion"
              aria-label={
                autoplay
                  ? pl
                    ? 'Wstrzymaj zmianę projektów'
                    : 'Pause project rotation'
                  : pl
                    ? 'Wznów zmianę projektów'
                    : 'Resume project rotation'
              }
              onClick={() => {
                setActive(null)
                setManual(autoplay)
              }}
            >
              <Icon name={autoplay ? 'pause' : 'play'} size={18} />
            </button>
          )}
          {active && (
            <button className="showcase-exit" onClick={() => activate(null)}>
              <Icon name="close" size={16} /> {pl ? 'Zakończ podgląd' : 'Exit preview'}
            </button>
          )}
        </div>
        <div className="showcase-project-detail">
          <div aria-live={autoplay ? 'off' : 'polite'} aria-atomic="true">
            <h3>
              {project.name} <span>{project.sector[locale]}</span>
            </h3>
            <p>{project.description[locale]}</p>
          </div>
          <div className="showcase-detail-actions">
            <button
              type="button"
              onClick={() => changeView(showingCode ? 'preview' : 'code')}
              aria-pressed={showingCode}
              disabled={!hydrated}
            >
              <Icon name="code" size={19} />
              {showingCode ? (pl ? 'Pokaż stronę' : 'Show website') : pl ? 'Pokaż kod' : 'Show code'}
            </button>
            <a href={projectUrl(selected, locale)}>
              {pl ? 'Otwórz pełną realizację' : 'Open the full experience'} <Icon name="external" size={18} />
            </a>
          </div>
        </div>
      </div>
      <div className="container">{children}</div>
    </section>
  )
}
