'use client'

import {useState} from 'react'
import {Icon} from './common/Icon'
import {ChapterTitle, numberOf} from './pages/Editorial'
import {pick} from '@/lib/i18n'
import {trackEvent} from '@/lib/analytics'
import type {Locale, HomepageContent} from '@/types/site'

export function DeliveryWorkflow({locale, home}: {locale: Locale; home: HomepageContent}) {
  const [active, setActive] = useState(0)
  const stages = home.stages
  if (!stages?.length) return null
  return <section className="ed-timeline" id="process" aria-labelledby="process-title">
    <header>
      <p className="ed-label">{home.processKicker.replace(/^\d+\s*\/\s*/, '') || pick(locale, 'Jak pracujemy', 'Our process')}</p>
      <h2 id="process-title"><ChapterTitle text={home.processTitle}/></h2>
      <p>{home.processDescription}</p>
      <div className="ed-meter" aria-hidden="true">{stages.map((_, i) => <i key={i} data-active={i <= active}/>)}</div>
    </header>
    <div className="ed-stages">{stages.map(({title, description}, i) =>
      <details key={i} name="delivery" open={i === active} onToggle={event => {
        if (event.currentTarget.open && i !== active) {
          setActive(i)
          trackEvent('demo_interaction', {area: 'delivery', step: i})
        }
      }}>
        <summary><span>{numberOf(i)}</span>{title}<Icon name="plus" size={20}/></summary>
        <p>{description}</p>
      </details>)}
    </div>
  </section>
}
