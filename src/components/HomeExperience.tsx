import Image from 'next/image'
import Link from 'next/link'
import {ParticleHero} from './ParticleHero'
import {FeaturedProjects} from './portfolio/FeaturedProjects'
import {ProjectShowcase} from './portfolio/ProjectShowcase'
import {Reviews} from './Reviews'
import {ConversationPhone} from './ConversationPhone'
import {ContactSection} from './forms/ContactSection'
import {Icon} from './common/Icon'
import {Reveal} from './animation/Reveal'
import {localMedia} from './pages/media'
import {heroCopy} from '@/lib/studio-copy'
import {pick,pagePath} from '@/lib/i18n'
import type {SiteData,Locale} from '@/types/site'

export function HomeExperience({data,locale}:{data:SiteData;locale:Locale}){
  const {settings,home,services}=data
  const portrait=localMedia(settings.founderPhoto)
  const servicePage=pagePath(locale,'services')
  return <main className="home-main" id="main">
    <ParticleHero settings={heroCopy(settings,locale)} locale={locale}/>
    <ProjectShowcase locale={locale}>
      <FeaturedProjects projects={data.projects} home={home} locale={locale}/>
    </ProjectShowcase>
    <section className="section home-services" id="services" aria-labelledby="services-heading">
      <div className="container home-services-layout">
        <Reveal className="home-section-head">
          <p className="eyebrow">02 / {home.servicesKicker.replace(/^\d+\s*\/\s*/,'')}</p>
          <h2 id="services-heading">{home.servicesTitle}</h2>
          <p>{home.servicesDescription}</p>
          <Link className="studio-link" href={servicePage}>{pick(locale,'Poznaj usługi i zobacz demo','Explore services and demos')} <Icon name="external"/></Link>
        </Reveal>
        <div className="home-services-grid">
          {services.map((service,i)=><details className="home-service" name="home-services" open={i===0} key={service.id}>
            <summary><span>{String(i+1).padStart(2,'0')}</span><strong>{service.title}</strong><Icon name="plus" size={22}/></summary>
            <div>
              <p>{service.description}</p>
              <Link href={servicePage+'?service='+service.id} className="studio-link">
                {pick(locale,'Zobacz przykład','View an example')} <Icon name="arrow" size={16}/>
              </Link>
            </div>
          </details>)}
        </div>
      </div>
    </section>

    <section className="section home-process" id="process" aria-label={pick(locale,'Jak pracujemy razem','How we work together')}>
      <div className="container"><ConversationPhone locale={locale} settings={settings} conversation={home.conversation} home={home}/></div>
    </section>

    <div className="section home-about" id="about" role="region" aria-labelledby="about-title">
      <Reveal className="container about-studio">
        <div>
          <p className="eyebrow">04 / {home.aboutKicker.replace(/^\d+\s*\/\s*/,'')}</p>
          <h2 id="about-title">{settings.trustHeadline}</h2>
          <div className="studio-founder">
            {portrait&&<Image src={portrait.url} width={62} height={62} alt={portrait.alt||''}/>}
            <div><strong>{settings.founderName}</strong><small>{settings.founderRole}</small></div>
          </div>
        </div>
        <div>
          <p>{settings.aboutCopy}</p>
          <ul>{home.trustItems.map((item,i)=><li key={i}><Icon name="check"/>{item.text}</li>)}</ul>
        </div>
      </Reveal>
    </div>
    <Reviews locale={locale}/>
    <div className="home-contact"><ContactSection settings={settings} home={home} faqs={data.faqs} locale={locale}/></div>
  </main>
}
