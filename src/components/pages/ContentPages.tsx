import Link from 'next/link'
import Image from 'next/image'
import {ContentPagination} from '../common/ContentPagination'
import {ProjectVisual} from '../ProjectVisual'
import {Icon} from '../common/Icon'
import {Reveal} from '../animation/Reveal'
import {pagePath, pick} from '@/lib/i18n'
import type {Pagination} from '@/lib/pagination'
import type {Project, Article, Settings, Locale} from '@/types/site'
import {EditorialHeading, numberOf, Talk, BackLink} from './Editorial'
import {demoHref} from './demos'
import {projectSections} from './concepts'
import {JournalArt} from './JournalArt'
import {Outline} from './Outline'
import {localMedia} from './media'

type IndexProps = {locale: Locale; pagination?: Pagination}

export function ProjectsPage({projects, locale, pagination}: IndexProps & {projects: Project[]}) {
  return <main id="main" className="ed-page">
    <div className="container">
      <EditorialHeading label={pick(locale, 'Portfolio', 'Work')}
        title={pick(locale, 'Projekty\naplikacji.', 'Application\ndesigns.')}
        summary={pick(locale, 'Zobacz, jak od codziennych zadań użytkownika przechodzimy do decyzji o interfejsie, danych i architekturze.', 'Explore how everyday tasks shape our decisions about product interfaces, data and architecture.')}>
        <Link className="ed-action" href={pagePath(locale, 'home') + '#product'}>
          {pick(locale, 'Zobacz też projekty stron WWW', 'Explore our website designs')}<Icon name="external" size={16}/>
        </Link>
      </EditorialHeading>
      {projects.map((p, i) => <Reveal key={p.id}>
        <article className="project-index-card ed-project">
          <ProjectVisual style={p.visualStyle} image={localMedia(p.image)} locale={locale}/>
          <div className="ed-project-copy">
            <div className="ed-label"><span>{numberOf(((pagination?.page || 1) - 1) * 12 + i)}</span>{p.category}</div>
            <h2><Link href={pagePath(locale, 'projects', p.slug)}>{p.title}<Icon name="external" size={26}/></Link></h2>
            <p>{p.summary}</p>
            <div className="ed-links">
              <Link className="ed-action" href={pagePath(locale, 'projects', p.slug)} aria-label={`${pick(locale, 'Opis projektu', 'Project details')} · ${p.title}`}>
                {pick(locale, 'Opis projektu', 'Project details')}<Icon name="arrow" size={16}/>
              </Link>
              {p.concept && <span className="ed-status">{pick(locale, 'Koncepcja', 'Concept')}</span>}
            </div>
          </div>
        </article>
      </Reveal>)}
      <ContentPagination value={pagination} base={pagePath(locale, 'projects')} locale={locale}/>
      {!projects.length && <p className="empty-state">{pick(locale, 'Brak opublikowanych projektów.', 'No projects have been published yet.')}</p>}
      <Talk locale={locale}/>
    </div>
  </main>
}

function Chapters({sections = [], locale, study = false}: {sections?: Article['sections']; locale: Locale; study?: boolean}) {
  if (!sections.length) return null
  return <div className="ed-reading">
    <Outline headings={sections.map(s => s.heading)} locale={locale}/>
    <div className="ed-prose">
      {sections.map((s, i) => <section id={`chapter-${i}`} className={study ? 'case-chapter' : undefined} key={i}>
        <h2><span aria-hidden="true">{numberOf(i)}</span>{s.heading}</h2>
        {(s.body || '').split('\n').filter(Boolean).map((text, j) => <p key={j}>{text}</p>)}
      </section>)}
    </div>
  </div>
}

export function CaseStudyPage({project: p, locale}: {project: Project; locale: Locale}) {
  const chapters = projectSections(p, locale)
  return <main id="main" className="ed-page ed-detail">
    <article className="container">
      <BackLink locale={locale} page="projects"/>
      <EditorialHeading label={p.category} title={p.title} summary={p.summary}>
        {p.concept && <span className="ed-status">{pick(locale, 'Koncepcja CodeMaster', 'CodeMaster concept')}</span>}
        {!p.concept && p.client && <span className="ed-status">{pick(locale, 'Klient', 'Client')} / {p.client}</span>}
      </EditorialHeading>
      <div className="ed-feature">
        <ProjectVisual style={p.visualStyle} image={localMedia(p.image)} locale={locale}/>
        <div>
          {p.result && <><p className="ed-label">{p.concept ? pick(locale, 'Cel projektu', 'Project goal') : pick(locale, 'Rezultat', 'Outcome')}</p><h2>{p.result}</h2></>}
          {!!p.technologies?.length && <ul className="content-tags" aria-label={pick(locale, 'Technologie', 'Technologies')}>
            {p.technologies.map((t, i) => <li key={i}>{t.name}</li>)}
          </ul>}
          {p.concept && <>
            <p>{pick(locale, 'To projekt koncepcyjny. Podgląd korzysta z przykładowych danych.', 'This is a concept project. The preview uses sample data.')}</p>
            <Link href={demoHref(locale, p.visualStyle)} className="ed-action">
              {pick(locale, 'Wypróbuj przykładową aplikację', 'Try the sample app')}<Icon name="external" size={16}/>
            </Link>
          </>}
        </div>
      </div>
      <Chapters sections={chapters} locale={locale} study/>
      <Talk locale={locale}/>
    </article>
  </main>
}

function Byline({article, locale}: {article: Article; locale: Locale}) {
  const date = new Date(article.publishedAt)
  const dateLabel = Number.isNaN(date.getTime()) ? pick(locale, 'Wersja robocza', 'Draft')
    : new Intl.DateTimeFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {day: 'numeric', month: 'long', year: 'numeric'}).format(date)
  const words = article.sections?.reduce((total, {body}) => total + (body || '').trim().split(/\s+/).length, 0) || 0
  return <>{article.author} / {dateLabel}{words > 0 && ` / ${Math.ceil(words / 200)} min`}</>
}

export function BlogIndex({articles, locale, pagination}: IndexProps & {articles: Article[]}) {
  return <main id="main" className="ed-page">
    <div className="container">
      <EditorialHeading label={pick(locale, 'Blog', 'Journal')} title={pick(locale, 'Notatki\nz pracowni.', 'Notes from\nthe studio.')}
        summary={pick(locale, 'Piszemy o tym, jak zaplanować projekt, co sprawdzić na prototypie i które decyzje warto zostawić człowiekowi.', 'How to scope a project, what to test with a prototype and which decisions are best left to people.')}/>
      <div className="ed-posts">
        {articles.map(a => <Reveal key={a.id}>
          <article>
            <Link href={pagePath(locale, 'blog', a.slug)}>
              <div className="ed-cover"><JournalArt article={a}/></div>
              <p className="ed-label"><Byline article={a} locale={locale}/></p>
              <h2>{a.title}</h2>
              <p>{a.excerpt}</p>
              <span className="ed-action">{pick(locale, 'Czytaj artykuł', 'Read article')}<Icon name="arrow" size={16}/></span>
            </Link>
          </article>
        </Reveal>)}
      </div>
      <ContentPagination value={pagination} base={pagePath(locale, 'blog')} locale={locale}/>
      {!articles.length && <p className="empty-state">{pick(locale, 'Brak opublikowanych artykułów.', 'No published articles.')}</p>}
      <Talk locale={locale}/>
    </div>
  </main>
}

export function ArticlePage({article: a, locale}: {article: Article; locale: Locale}) {
  const image = localMedia(a.cover)
  const related = a.relatedPosts?.filter((p): p is Article => typeof p === 'object' && p !== null && p.id !== a.id)
  return <main id="main" className="ed-page ed-detail ed-article">
    <article className="container">
      <BackLink locale={locale} page="blog"/>
      <EditorialHeading label={<Byline article={a} locale={locale}/>} title={a.title} summary={a.excerpt}>
        {!!a.tags?.length && <ul className="content-tags" aria-label={pick(locale, 'Tematy artykułu', 'Article topics')}>
          {a.tags.filter(t => t.name).map((t, i) => <li key={i}>{t.name}</li>)}
        </ul>}
      </EditorialHeading>
      {image && <Image className="ed-article-image" src={image.url} alt={image.alt || a.title} width={1200} height={720}/>}
      <Chapters sections={a.sections} locale={locale}/>
      {!!related?.length && <aside className="ed-related">
        <h2>{pick(locale, 'Powiązane artykuły', 'Related articles')}</h2>
        {related.map(p => <Link className="ed-action" key={p.id} href={pagePath(locale, 'blog', p.slug)}>{p.title}<Icon name="arrow" size={16}/></Link>)}
      </aside>}
      <Talk locale={locale}/>
    </article>
  </main>
}
export function PrivacyPage({settings:s,locale,cookies=false}:{settings:Settings;locale:Locale;cookies?:boolean}){
 const pl=locale==='pl'
 return <main id="main" className="ed-page ed-legal">
    <article className="container">
      <EditorialHeading label={pick(locale,'Informacje','Information')} title={cookies ? pick(locale,'Pliki cookies', 'Cookies') : pick(locale,'Informacja\no prywatności', 'Privacy\ninformation')}/>
      <div className="ed-reading">
        <nav className="ed-outline" aria-label={pick(locale,'Informacje', 'Information')}>
          <Link aria-current={!cookies ? 'page' : undefined} href={pagePath(locale, 'privacy')}>{pick(locale,'Prywatność', 'Privacy')}</Link>
          <Link aria-current={cookies ? 'page' : undefined} href={pagePath(locale, 'cookies')}>Cookies</Link>
        </nav>{cookies?<div className="ed-prose">
  <h2>{pl?'Bez reklamowego śledzenia':'No advertising tracking'}</h2><p>{pl?'Publiczna część tej witryny nie instaluje reklamowych ani analitycznych cookies. Nie korzysta z zewnętrznych odtwarzaczy ani trackerów. Czcionki udostępniamy lokalnie z tego serwera. Formularze korzystają z Cloudflare Turnstile w celu ochrony przed botami.':'The public website does not set advertising or analytics cookies. It does not use embedded external players or trackers. Fonts are served locally from this server. Forms use Cloudflare Turnstile for bot protection.'}</p>
  <h2>{pl?'Dane demonstracyjne w przeglądarce':'Demo data in your browser'}</h2><p>{pl?'Dema produktów zapisują wybrane mieszkania, statusy lokali, notatki, zadania, decyzje, koszyk i uwagi w localStorage tej przeglądarki. Dane te nie są wysyłane na serwer. Nie wpisuj danych prawdziwych klientów do demonstracji. Rezerwacja lokalu w demo nie jest rzeczywistą rezerwacją. Przycisk przywrócenia danych usuwa Twoje zmiany w wybranym demo. Cały zapis można usunąć w ustawieniach danych witryny przeglądarki. W załącznikach demonstracyjnych zapisywana jest jedynie nazwa i rozmiar, nie zawartość pliku.':'Product demos store saved residences, unit statuses, notes, tasks, decisions, cart and feedback in this browser’s localStorage. These data are not sent to the server. Do not enter real customer information in the demos. A demo apartment reservation is not a real reservation. Resetting sample data removes your changes in the selected demo; browser site-data settings can remove all stored data. Demo attachments retain only the file name and size, not file content.'}</p>
  <h2>{pl?'Panel administracyjny':'Administration panel'}</h2><p>{pl?'Logowanie do panelu CMS wymaga technicznych cookies sesji. Służą do uwierzytelnienia administratora i nie są wykorzystywane do reklamy.':'The CMS administration panel requires technical session cookies for authentication. They are not used for advertising.'}</p>
  <h2>{pl?'Ustawienia animacji':'Animation settings'}</h2><p>{pl?'Przycisk pauzy zmienia zachowanie animacji w bieżącej sesji strony. Nie zapisuje identyfikatora użytkownika. Witryna respektuje systemowe ustawienie ograniczenia ruchu.':'The motion pause control affects the current page session without storing a user identifier. The site respects the system reduced-motion preference.'}</p>
 </div>:<div className="ed-prose">
  <h2>{pl?'Kto odpowiada za dane':'Who is responsible'}</h2><p>{s.privacyInfo?.legalName||s.founderName}, {s.brandName}. {pl?'Kontakt w sprawach prywatności:':'Privacy contact:'} {s.email.endsWith('.invalid')
    ? <Link href={pagePath(locale, 'contact')}>{pick(locale, 'Formularz kontaktowy', 'Contact form')}</Link>
    : <a href={`mailto:${s.email}`}>{s.email}</a>}.</p>{s.privacyInfo?.legalAddress&&<p>{s.privacyInfo.legalAddress}</p>}
  {s.privacyInfo?.retentionDescription&&<><h2>{pl?'Okres przechowywania':'Retention period'}</h2><p>{s.privacyInfo.retentionDescription}</p></>}{s.privacyInfo?.hostingProvider&&<><h2>Hosting</h2><p>{s.privacyInfo.hostingProvider}</p></>}
  <h2>{pl?'Co przekazujesz w formularzu':'What you submit'}</h2><p>{pl?'Formularz i kreator briefu zbierają dane, które wpisujesz: imię, adres e-mail, opis pomysłu i opcjonalne informacje o firmie, telefonie, terminie, budżecie lub załącznik. Zapytanie służy do odpowiedzi i omówienia współpracy. Nie zapisuje Cię do newslettera.':'The form and brief builder collect the information you enter: your name, email, description and optional company details, phone, timeline, budget or attachment. Your enquiry is used to reply and discuss potential work. It does not subscribe you to a newsletter.'}</p>
  <h2>{pl?'Gdzie trafia wiadomość':'Where your message goes'}</h2><p>{pl?'Wiadomości zapisują się w bazie danych witryny i są dostępne dla uprawnionego administratora. Asystent jest kreatorem formularza, a nie zewnętrznym modelem AI. Nie wysyła treści rozmowy do dostawcy sztucznej inteligencji.':'Messages are stored in this website’s database and are accessible to an authorized administrator. The assistant is a guided form, not an external AI model. It does not send the conversation to an AI provider.'}</p>
  <h2>{pl?'Kontrola i kontakt':'Control and contact'}</h2><p>{pl?'Możesz napisać, aby zapytać o swoje dane, poprosić o ich poprawienie lub usunięcie. Nie przesyłaj haseł, kluczy dostępu, dokumentów tożsamości ani danych szczególnie wrażliwych. Zakres przetwarzania związany z realizacją projektu ustalamy osobno przy nawiązaniu współpracy.':'You can contact us to ask about your data, request a correction or ask for deletion. Do not send passwords, access keys, identity documents or particularly sensitive data. Data processing for an actual project is agreed separately when the collaboration begins.'}</p>
  <h2>{pl?'Bezpieczeństwo formularza':'Form security'}</h2><p>{pl?'W celu ograniczenia spamu witryna stosuje czasowe limity zapytań i krótkotrwałe tokeny formularza. Ochrona antyspamowa nie służy profilowaniu reklamowemu.':'The website uses temporary request limits and short-lived form tokens to reduce spam. These controls are not used for advertising profiles.'}</p>
 </div>}</div></article></main>
}
