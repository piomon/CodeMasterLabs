'use client'

import {useEffect, useState, type KeyboardEvent} from 'react'
import {ServiceExample} from './ServiceExample'
import {Icon} from '../common/Icon'
import {trackEvent} from '@/lib/analytics'
import {pick} from '@/lib/i18n'
import type {Service, Locale} from '@/types/site'

export function ServiceExperience({services, locale}: {services: Service[]; locale: Locale}) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    function sync() {
      const key = new URLSearchParams(location.search).get('service')
      setActive(Math.max(0, services.findIndex(s => String(s.id) === key)))
    }
    sync()
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [services])

  if (!services.length) return <p className="empty-state">{pick(locale, 'Nie opublikowano jeszcze usług.', 'No services have been published yet.')}</p>
  const current = Math.min(active, services.length - 1)
  const selected = services[current]

  function select(index: number) {
    setActive(index)
    const url = new URL(location.href)
    url.searchParams.set('service', String(services[index].id))
    history.replaceState(null, '', url)
    trackEvent('service_select', {option: services[index].shortLabel})
  }

  function keydown(event: KeyboardEvent, index: number) {
    let next = index
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % services.length
    else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + services.length) % services.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = services.length - 1
    else return
    event.preventDefault()
    select(next)
    document.getElementById(`service-tab-${next}`)?.focus()
  }

  const label = pick(locale, 'Wybierz obszar usług', 'Choose a service')
  return <section className="ed-services" aria-label={label}>
    <div className="ed-tab-list" role="tablist" aria-orientation="vertical" aria-label={label}>
      {services.map((service, i) => <button id={`service-tab-${i}`} key={service.id} type="button" role="tab"
        aria-selected={i === current} aria-controls="service-panel" tabIndex={i === current ? 0 : -1}
        onClick={() => select(i)} onKeyDown={e => keydown(e, i)}>
        <span>{String(i + 1).padStart(2, '0')}</span>
        {service.title}
        <Icon name="arrow" size={20}/>
      </button>)}
    </div>
    <label className="ed-service-picker">{label}
      <select value={current} onChange={event => select(Number(event.target.value))} aria-controls="service-panel">
        {services.map((service, i) => <option value={i} key={service.id}>{service.title}</option>)}
      </select>
    </label>
    <div id="service-panel" role="tabpanel" aria-labelledby={`service-tab-${current}`} tabIndex={0}>
      <div key={selected.id} className="ed-panel">
        <p className="ed-label">{pick(locale, 'Przykład', 'Example')} / {selected.shortLabel}</p>
        <h2>{selected.outcome || selected.title}</h2>
        <p>{selected.description}</p>
        <ServiceExample service={selected} locale={locale}/>
      </div>
    </div>
    <noscript>{services.slice(1).map(service => <article key={service.id}><h2>{service.title}</h2><p>{service.description}</p></article>)}</noscript>
  </section>
}
