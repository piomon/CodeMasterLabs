import {EditorialHeading} from './pages/Editorial'
import {ServiceExperience} from './services/ServiceExperience'
import {Icon} from './common/Icon'
import {pick} from '@/lib/i18n'
import type {HomepageContent, Locale, Service} from '@/types/site'

type Props = {home: HomepageContent; services: Service[]; locale: Locale}

export function CapabilitiesSection({home, services, locale}: Props) {
  return <>
    <EditorialHeading label={pick(locale, 'Usługi', 'Services')} title={home.servicesTitle} summary={home.servicesDescription}>
      <a className="ed-action" href="#contact">{pick(locale, 'Porozmawiajmy o projekcie', 'Let’s discuss your project')}<Icon name="down" size={16}/></a>
    </EditorialHeading>
    <ServiceExperience services={services} locale={locale}/>
  </>
}
