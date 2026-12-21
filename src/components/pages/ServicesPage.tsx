import {ContactSection} from '../forms/ContactSection'
import {CapabilitiesSection} from '../CapabilitiesSection'
import {ApproachSection} from '../ApproachSection'
import {DeliveryWorkflow} from '../DeliveryWorkflow'
import type {Locale, SiteData} from '@/types/site'

export function ServicesPage({data, locale}: {data: SiteData; locale: Locale}) {
  return <main id="main" className="ed-page">
    <div className="container">
      <CapabilitiesSection home={data.home} services={data.services} locale={locale}/>
      <ApproachSection locale={locale}/>
      <DeliveryWorkflow locale={locale} home={data.home}/>
    </div>
    <ContactSection settings={data.settings} home={data.home} faqs={data.faqs} locale={locale}/>
  </main>
}
