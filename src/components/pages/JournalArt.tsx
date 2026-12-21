import Image from 'next/image'
import {localMedia} from './media'
import type {Article} from '@/types/site'

/** Geometric covers stay stable when editors reorder the feed. A CMS cover always wins. */
export function JournalArt({article}: {article: Article}) {
  const image = localMedia(article.cover)
  if (image && image.url) return <Image src={image.url} alt={image.alt || ''} fill sizes="(max-width: 760px) 95vw, 35vw" style={{objectFit: 'cover'}}/>
  const variant = article.slug === 'od-problemu-do-dobrego-systemu' ? 0
    : article.slug === 'agent-ai-i-human-approval' ? 1
    : article.slug === 'demo-przed-realizacja' ? 2 : article.slug.length % 3
  return <svg viewBox="0 0 480 320" className={`ed-print ed-print-${variant}`} aria-hidden="true" fill="none" stroke="currentColor">
    <g className="ed-print-ink">
      {variant === 0 && Array.from({length: 32}, (_, i) =>
        <ellipse key={i} rx="184" ry="69" cx={202 + i * 2.5} cy="160" transform={`rotate(${i * 3 - 25} ${202 + i * 2.5} 160)`}/>)}
      {variant === 1 && Array.from({length: 24}, (_, i) =>
        <path key={i} d={`M-20 ${i * 10 + 48} Q85 ${i * 18 - 30} 158 ${120 + i * 1.8} T302 ${170 + i * 4} T490 ${115 + i * 11}`} strokeWidth="2.4"/>)}
      {variant === 2 && Array.from({length: 32}, (_, i) =>
        <rect key={i} x="134" y="54" width="212" height="212" rx="14" transform={`translate(${i * 3.8 - 56} 0) rotate(${i * 2.8} 240 160)`}/>)}
    </g>
  </svg>
}
