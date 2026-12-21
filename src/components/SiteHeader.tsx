'use client'

import Link from 'next/link'
import {usePathname} from 'next/navigation'
import {useEffect,useState} from 'react'
import {Dialog} from './common/Dialog'
import {Icon} from './common/Icon'
import {pagePath,pick,safeHref,languagePaths} from '@/lib/i18n'
import type {Locale,NavigationContent,Settings} from '@/types/site'

type Props={settings:Settings;nav:NavigationContent;locale:Locale}

export function SiteHeader({settings,nav,locale}:Props) {
  const [open,setOpen]=useState(false)
  const [scrolled,setScrolled]=useState(false)
  const [hydrated,setHydrated]=useState(false)
  const pathname=usePathname()||'/'
  const language=languagePaths(pathname)||{pl:'/',en:'/en'}
  const home=pagePath(locale,'home')
  const contact=home+'#contact'
  useEffect(()=>{
    setHydrated(true)
    const update=()=>setScrolled(window.scrollY>24)
    update()
    window.addEventListener('scroll',update,{passive:true})
    return ()=>window.removeEventListener('scroll',update)
  },[])
  const links=nav.links.map(link=>{
    if(link.href===home+'#journal')return {href:pagePath(locale,'blog'),label:link.label==='Journal'&&locale==='pl'?'Blog':link.label}
    if(link.href===home+'#work')return {href:home+'#product',label:['Koncepcje','Concepts'].includes(link.label)?pick(locale,'Realizacje','Work'):link.label}
    return {...link,href:safeHref(link.href,home)}
  })
  const logo=<><span className="brand-symbol" aria-hidden="true"><i/><i/><i/></span><span>{settings.brandName}<span className="brand-period">.</span></span></>
  return <header className={'site-header'+(scrolled?' is-scrolled':'')}>
    <div className="header-inner container">
      <Link href={home} className="brand" aria-label={settings.brandName+' '+pick(locale,'strona główna','home')}>{logo}</Link>
      <nav className="desktop-nav" aria-label={pick(locale,'Nawigacja główna','Main navigation')}>
        {links.map(({href,label})=><Link key={href} href={href} aria-current={pathname===href?'page':undefined}>{label}</Link>)}
      </nav>
      <div className="header-actions">
        <div className="language-switch" role="group" aria-label={pick(locale,'Język strony','Site language')}>
          {/* A full navigation refreshes the header-derived locale in the root layout. */}
          {(['pl','en'] as const).map(lang=><a key={lang} href={language[lang]} hrefLang={lang}
            aria-current={locale===lang?'page':undefined}
            onClick={event=>{
              const target=new URL(language[lang],window.location.origin)
              const query=new URLSearchParams(location.search)
              for(const key of ['page','service']){
                const value=query.get(key)
                if(value&&/^\d+$/.test(value))target.searchParams.set(key,value)
              }
              target.hash=location.hash
              event.currentTarget.href=target.href
            }}>{lang.toUpperCase()}</a>)}
        </div>
        <Link className="header-cta" href={contact}>{nav.cta}<Icon name="external" size={16}/></Link>
        <button className="menu-trigger" onClick={()=>setOpen(true)} disabled={!hydrated} aria-expanded={open} aria-label={pick(locale,'Otwórz menu','Open menu')}><Icon name="menu"/></button>
      </div>
      <Dialog open={open} onClose={()=>setOpen(false)} label={pick(locale,'Menu nawigacji','Navigation menu')} className="menu-dialog">
        <div className="menu-top"><span className="brand">{logo}</span>
          <button className="icon-button" onClick={()=>setOpen(false)} aria-label={pick(locale,'Zamknij menu','Close menu')}><Icon name="close"/></button>
        </div>
        <nav>{[...links,{href:contact,label:pick(locale,'Kontakt','Contact')}].map(({href,label},i)=>
          <Link key={href} href={href} onClick={()=>setOpen(false)}><small>{String(i+1).padStart(2,'0')}</small>{label}<Icon name="external"/></Link>
        )}</nav>
        <div className="menu-bottom"><span>{settings.brandName} / {settings.brandSuffix}</span>
          {!settings.email.endsWith('.invalid')&&<a href={'mailto:'+settings.email}>{settings.email}</a>}
        </div>
      </Dialog>
    </div>
  </header>
}
