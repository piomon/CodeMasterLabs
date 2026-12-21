import Link from 'next/link'
import type {ReactNode} from 'react'
import {Icon} from '../common/Icon'
import {Button} from '../common/Button'
import type {Locale} from '@/types/site'
import {pick, pagePath} from '@/lib/i18n'
import './editorial.css'

export function numberOf(index: number) {
  return String(index + 1).padStart(2, '0')
}

export function ChapterTitle({text}: {text: string}) {
  const [first, ...rest] = text.trim().split(/\r?\n/)
  return <>{first}{rest.length > 0 && <em>{rest.join('\n')}</em>}</>
}

type HeadingProps = {
  label: ReactNode
  title: string
  summary?: string
  children?: ReactNode
}

export function EditorialHeading({label, title, summary, children}: HeadingProps) {
  return <header id="top" className="ed-heading">
    <div>
      <p className="ed-label">{label}</p>
      <h1><ChapterTitle text={title}/></h1>
    </div>
    {(summary || children) && <div className="ed-lead">
      {summary && <p>{summary}</p>}
      {children}
    </div>}
  </header>
}

export function BackLink({locale, page}: {locale: Locale; page: 'projects' | 'blog'}) {
  return <Link className="ed-back" href={pagePath(locale, page)}>
    <Icon name="arrow" size={16}/>
    {page === 'projects' ? pick(locale, 'Wszystkie projekty', 'All projects') : pick(locale, 'Wszystkie artykuły', 'All articles')}
  </Link>
}

export function Talk({locale}: {locale: Locale}) {
  return <section className="ed-outro">
    <h2>{pick(locale, 'Co chcesz usprawnić w swojej firmie?', 'What would you like to improve in your business?')}</h2>
    <Button href={pagePath(locale, 'contact')}>{pick(locale, 'Porozmawiajmy o projekcie', 'Let’s talk about your project')}</Button>
  </section>
}
