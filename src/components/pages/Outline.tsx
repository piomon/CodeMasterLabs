'use client'

import {useEffect, useRef, useState} from 'react'
import {pick} from '@/lib/i18n'
import type {Locale} from '@/types/site'

export function Outline({headings, locale}: {headings: string[]; locale: Locale}) {
  const [current, setCurrent] = useState(0)
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const sections = headings.map((_, i) => document.getElementById(`chapter-${i}`))
    let frame = 0
    function sync() {
      frame = 0
      const top = Math.max(95, Math.min(window.innerHeight * 0.2, 136))
      let active = 0
      for (let i = 0; i < sections.length; i++) {
        const section = sections[i]
        if (section && section.getBoundingClientRect().top <= top) active = i
      }
      setCurrent(active)
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(sync) }
    sync()
    window.addEventListener('scroll', schedule, {passive: true})
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [headings])
  useEffect(() => {
    const wrapper = list.current
    const link = wrapper?.children[current]
    if (!wrapper || !link || wrapper.contains(document.activeElement)) return
    const rect = link.getBoundingClientRect()
    const bounds = wrapper.getBoundingClientRect()
    if (rect.top < bounds.top) wrapper.scrollTop += rect.top - bounds.top
    if (rect.bottom > bounds.bottom) wrapper.scrollTop += rect.bottom - bounds.bottom
  }, [current])
  if (!headings.length) return null
  const label = pick(locale, 'Spis treści', 'Contents')
  return <nav className="ed-outline" aria-label={label}>
    <p className="ed-label">{label}</p>
    <div ref={list}>{headings.map((title, i) => <a href={`#chapter-${i}`} key={i} aria-current={current === i ? 'location' : undefined}>
      <span>{String(i + 1).padStart(2, '0')}</span>{title}
    </a>)}</div>
  </nav>
}
