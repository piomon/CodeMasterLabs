import Link from 'next/link'
import {Icon} from './common/Icon'
import {pagePath, pick} from '@/lib/i18n'
import type {Locale} from '@/types/site'

export function ApproachSection({locale}: {locale: Locale}) {
  const links = [
    {href: pagePath(locale, 'projects'), title: pick(locale, 'Projekty aplikacji', 'Application studies')},
    {href: `${pagePath(locale, 'home')}#product`, title: pick(locale, 'Strony internetowe', 'Website designs')},
    {href: `${locale === 'en' ? '/en' : ''}/demos/real-estate`, title: pick(locale, 'Demo dla dewelopera', 'Property developer demo')},
  ]
  return <nav className="ed-explore" aria-label={pick(locale, 'Przykłady', 'Examples')}>
    <p className="ed-label">{pick(locale, 'Zobacz w praktyce', 'Explore examples')}</p>
    {links.map(({href, title}) => <Link className="ed-action" href={href} key={href}>
      {title}<Icon name="external" size={16}/>
    </Link>)}
  </nav>
}
