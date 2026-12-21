import {useState} from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {Icon} from '../common/Icon'
import {ProjectVisual} from '../ProjectVisual'
import {demoHref} from '../pages/demos'
import {projectUrl} from '../portfolio/project-data'
import {pick} from '@/lib/i18n'
import type {Locale, Service} from '@/types/site'

function Integration({locale}: {locale: Locale}) {
  const [delivered, setDelivered] = useState(false)
  const steps = locale === 'pl' ? ['Formularz', 'API', 'CRM'] : ['Form', 'API', 'CRM']
  return <div className="lab-preview lab-integration">
    <div className="lab-surface">
      <div className="lab-row"><strong><Icon name="link"/>Webhook</strong><span>POST /leads</span></div>
      <div className="lab-pipeline" data-done={delivered}>{steps.map((step, i) =>
        <div key={step}><Icon name={(['file', 'code', 'layers'] as const)[i]}/>{step}</div>)}
      </div>
      <button type="button" aria-pressed={delivered} onClick={() => setDelivered(!delivered)}>
        <Icon name={delivered ? 'refresh' : 'play'} size={16}/>
        {delivered ? pick(locale, 'Dodano do CRM · Resetuj', 'Added to CRM · Reset') : pick(locale, 'Symuluj nowe zapytanie', 'Simulate new enquiry')}
      </button>
    </div>
  </div>
}

function Upgrade({locale}: {locale: Locale}) {
  const [checked, setChecked] = useState([true, true, false])
  const tasks = locale === 'pl'
    ? ['Kopia danych', 'Import próbny', 'Porównanie wyników']
    : ['Data backup', 'Trial import', 'Compare results']
  return <div className="lab-preview lab-upgrade">
    <div className="lab-surface">
      <div className="lab-row"><strong><Icon name="layers"/>{pick(locale, 'Migracja', 'Migration')}</strong>
        <span aria-live="polite">{checked.filter(Boolean).length} / {tasks.length}</span>
      </div>
      {tasks.map((task, i) => <label key={task}>
        <input type="checkbox" checked={checked[i]} onChange={() => setChecked(values => values.map((value, j) => i === j ? !value : value))}/>
        {task}
      </label>)}
    </div>
  </div>
}

export function ServiceExample({service, locale}: {service: Service; locale: Locale}) {
  const {visualStyle, shortLabel} = service
  const website = visualStyle === 'web' && shortLabel === 'DIGITAL EXPERIENCE'
  const integration = visualStyle === 'web' && shortLabel === 'INTEGRATIONS'
  const upgrade = visualStyle === 'dashboard' && shortLabel === 'MODERNIZATION'
  const style = visualStyle === 'dashboard' && shortLabel === 'WEB / PWA' ? 'web' : visualStyle
  const href = website ? projectUrl('atelier', locale) : demoHref(locale, style)
  return <>
    {website ? <div className="lab-preview lab-site">
      <Image src="/images/showcase/atelier-courtyard.jpg" fill sizes="(max-width: 800px) 95vw, 52vw" alt={pick(locale, 'Dziedziniec prywatnego domu', 'A private courtyard')}/>
      <strong>ATELIER</strong>
    </div> : integration ? <Integration locale={locale}/> : upgrade ? <Upgrade locale={locale}/> :
      <ProjectVisual style={style} locale={locale}/>}
    <Link className="ed-action" href={href}>
      {website ? pick(locale, 'Otwórz projekt strony', 'Explore the website')
        : integration ? pick(locale, 'Zobacz przykładowy portal klienta', 'Try the customer portal')
        : pick(locale, 'Otwórz przykładową aplikację', 'Launch sample app')}<Icon name="external" size={16}/>
    </Link>
  </>
}
