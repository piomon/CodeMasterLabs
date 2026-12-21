'use client'

import {useEffect, useRef} from 'react'
import {useMotion} from './animation/MotionProvider'
import {Sculpture} from './animation/Sculpture'
import {useReducedMotion} from '@/hooks/useReducedMotion'
import {Button} from './common/Button'
import {Icon} from './common/Icon'
import {pick, pagePath} from '@/lib/i18n'
import type {heroCopy} from '@/lib/studio-copy'
import type {Locale} from '@/types/site'
import './cosmic-hero.css'

export function ParticleHero({settings,locale}:{settings:ReturnType<typeof heroCopy>;locale:Locale}) {
  const canvas=useRef<HTMLCanvasElement>(null)
  const heading=useRef<HTMLHeadingElement>(null)
  const {paused,toggle}=useMotion()
  const reduced=useReducedMotion()
  const pl=locale==='pl'
  const route=pagePath(locale,'home')
  const title=settings.heroTitle.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
  const off=paused||reduced
  useEffect(()=>{
    if(off)return
    let cancelled=false, dispose:(()=>void)|undefined
    import('./animation/particle-engine').then(({createParticleTypography})=>{
      if(!cancelled&&canvas.current&&heading.current)dispose=createParticleTypography(canvas.current,heading.current)
    }).catch(()=>{/* The semantic text is always visible. */})
    return()=>{cancelled=true;dispose?.()}
  },[off,settings.heroTitle])

  return <section className="hero cosmic-hero" id="top" aria-labelledby="hero-heading">
    <div className="hero-content container">
      <div className="hero-text">
        <p className="eyebrow hero-eyebrow"><span aria-hidden="true"/>{settings.heroEyebrow}</p>
        <div className="particle-stage">
          <h1 id="hero-heading" ref={heading}>{title.map((line,i)=>
            <span key={i} data-particle-line="">{line}{i===title.length-1&&<canvas ref={canvas} aria-hidden="true"/>}</span>
          )}</h1>
        </div>
        <div className="hero-business-copy" data-animated-copy="led-power">
          <p className="hero-client-line">{settings.heroLead}</p>
        </div>
        <div className="hero-actions">
          <Button href={route+'#product'} event="hero_cta">{settings.primaryCTA}</Button>
          <Button href={route+'#contact'} variant="secondary" event="hero_cta">{settings.secondaryCTA}</Button>
        </div>
      </div>
      <Sculpture/>
    </div>
    <div className="hero-bottom container">
      <a href="#product" className="scroll-cue"><Icon name="down" size={17}/>{pick(locale,'Przewiń w dół','Scroll to explore')}</a>
      <button className="motion-toggle" onClick={toggle} disabled={reduced} aria-pressed={paused}
        aria-label={pick(locale,paused?'Wznów animacje':'Wstrzymaj animacje',paused?'Resume animations':'Pause animations')}>
        <Icon name={off?'play':'pause'} size={15}/>
        {reduced?(pl?'Ruch ograniczony':'Reduced motion'):paused?(pl?'Wznów animacje':'Resume motion'):(pl?'Pauza animacji':'Pause motion')}
      </button>
    </div>
  </section>
}
