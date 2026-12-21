'use client'

import {useState} from 'react'
import Image from 'next/image'
import {Icon} from './common/Icon'
import {pick} from '@/lib/i18n'
import type {Locale, Media, VisualStyle} from '@/types/site'
import './pages/previews.css'

type PreviewProps = {locale: Locale}

function Operations({locale}: PreviewProps) {
  const [period, setPeriod] = useState(0)
  const periods = locale === 'pl' ? ['Tydzień', 'Miesiąc'] : ['Week', 'Month']
  const values = period === 0 ? [23, 45, 37, 74, 65, 77, 95] : [74, 53, 89, 65, 76, 80, 48, 95, 91, 62, 53, 88, 98, 70]
  return <div className="lab-ops lab-surface">
    <div className="lab-row"><strong><Icon name="layers"/>Operations</strong><small>PM</small></div>
    <div className="lab-row">
      <div>
        <span>{pick(locale, 'Ukończone zadania', 'Tasks completed')}</span>
        <strong className="lab-total">{period === 0 ? 24 : 96}</strong>
      </div>
      <div className="lab-toggle">{periods.map((title, i) =>
        <button type="button" key={title} aria-pressed={i === period} onClick={() => setPeriod(i)}>{title}</button>)}</div>
    </div>
    <div className="lab-bars" key={period} aria-hidden="true">
      {values.map((height, i) => <i key={i} style={{height: `${height}%`, animationDelay: `${i * 26}ms`}}/>)}
    </div>
    <div className="lab-row"><span>{pick(locale, 'W toku', 'In progress')} · {period === 0 ? 6 : 14}</span><span>{pick(locale, 'Planowane', 'Planned')} · {period === 0 ? 8 : 32}</span></div>
  </div>
}

function Approval({locale}: PreviewProps) {
  const [approved, setApproved] = useState(false)
  return <div className="lab-review">
    <div className="lab-source"><Icon name="file"/><span>{pick(locale, 'Faktura', 'Invoice')} #048</span></div>
    <div className="lab-track" aria-hidden="true"/>
    <div className="lab-surface">
      <div className="lab-row"><strong><Icon name="spark"/>{pick(locale, 'Asystent zakupów', 'Purchasing assistant')}</strong><span>AI</span></div>
      <p>{pick(locale, 'Kwota różni się od zamówienia. Przekazać do weryfikacji?', 'Amount does not match the order. Send for review?')}</p>
      <button type="button" aria-pressed={approved} onClick={() => setApproved(!approved)}>
        <Icon name={approved ? 'check' : 'shield'} size={18}/>
        {approved ? pick(locale, 'Zatwierdzono · Cofnij', 'Approved · Undo') : pick(locale, 'Zatwierdź w demo', 'Approve in demo')}
      </button>
    </div>
  </div>
}

function Commerce({locale}: PreviewProps) {
  const [quantity, setQuantity] = useState(1)
  return <div className="lab-stock">
    <div className="lab-book" aria-hidden="true">
      <div>01<span>GRAPHITE</span></div>
    </div>
    <div className="lab-checkout lab-surface">
      <div className="lab-row"><Icon name="cart"/><span>{pick(locale, 'Koszyk', 'Cart')} / 01</span></div>
      <p>{pick(locale, 'Notes', 'Notebook')}<br/>Graphite</p>
      <span>{pick(locale, 'Papier w kropki', 'Dotted paper')} · A5</span>
      <div className="lab-quantity">
        <button type="button" aria-label={pick(locale, 'Odejmij sztukę', 'Remove a unit')} onClick={() => setQuantity(quantity - 1)} disabled={quantity <= 1}>−</button>
        <span>{quantity}</span>
        <button type="button" aria-label={pick(locale, 'Dodaj sztukę', 'Add a unit')} onClick={() => setQuantity(quantity + 1)} disabled={quantity >= 18}>+</button>
      </div>
      <strong aria-live="polite">{quantity * 79} {pick(locale, 'zł', 'PLN')}</strong>
    </div>
  </div>
}

function ClientPortal({locale}: PreviewProps) {
  const [view, setView] = useState(0)
  const tabs = locale === 'pl' ? ['Projekt', 'Pliki', 'Odbiór'] : ['Project', 'Files', 'Review']
  const titles = locale === 'pl' ? ['Wersja do testów', 'Dokumentacja', 'Decyzja klienta'] : ['Test release', 'Documentation', 'Client decision']
  const summaries = locale === 'pl' ? ['Nowa strona główna', 'Makiety.pdf · 2,1 MB', 'Oczekuje na akceptację'] : ['New home page', 'Wireframes.pdf · 2.1 MB', 'Pending approval']
  return <div className="lab-portal lab-surface">
    <div className="lab-row"><strong><Icon name="grid"/>{pick(locale, 'Portal klienta', 'Client portal')}</strong><span>V.08</span></div>
    <div className="lab-toggle">{tabs.map((tab, i) =>
      <button type="button" key={tab} onClick={() => setView(i)} aria-pressed={view === i}>{tab}</button>)}</div>
    <div className="lab-slide" key={view}>
      <Icon name={(['layers', 'file', 'check'] as const)[view]}/>
      <p>{titles[view]}</p>
      <span>{summaries[view]}</span>
    </div>
  </div>
}

type VisualProps = PreviewProps & {
  style?: VisualStyle
  image?: Pick<Media, 'url' | 'alt'> | null
}

export function ProjectVisual({style = 'dashboard', locale, image}: VisualProps) {
  const Preview = style === 'mobile' ? Commerce : style === 'ai' ? Approval : style === 'web' ? ClientPortal : Operations
  return <div className={`lab-preview lab-${style}`} role="group" aria-label={pick(locale, 'Podgląd projektu', 'Project preview')}>
    {image?.url ? <Image src={image.url} alt={image.alt || ''} fill sizes="(max-width: 760px) 95vw, 56vw" style={{objectFit: 'cover'}}/> : <Preview locale={locale}/>}
  </div>
}
