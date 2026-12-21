import type {Locale,Settings} from '@/types/site'

// Keep customised CMS copy verbatim. Resolve only the previous starter text
// when rendering, without rewriting stored content, drafts or revisions.
const previous={
  pl:{
    heroTitle:'Twój pomysł.\nNasza technologia.\nWspólny sukces.',
    heroLead:'Tworzymy strony, aplikacje i systemy, które rozwijają Twój biznes.',
    heroEyebrow:'SOFTWARE · SYSTEMY · AUTOMATYZACJA · AI',
    primaryCTA:'Zobacz koncepcje', secondaryCTA:'Porozmawiajmy o projekcie',
  },
  en:{
    heroTitle:'Your idea.\nOur technology.\nShared success.',
    heroLead:'We create websites, applications and systems that help your business grow.',
    heroEyebrow:'SOFTWARE · SYSTEMS · AUTOMATION · AI',
    primaryCTA:'Explore concepts', secondaryCTA:'Let’s discuss your project',
  },
}

export const studioCopy={
  pl:{
    heroTitle:'Od pomysłu\ndo działającego\nproduktu.',
    heroLead:'Projektujemy i rozwijamy aplikacje webowe, systemy dla firm oraz automatyzacje z wykorzystaniem AI.',
    heroEyebrow:'Software house  /  CodeMaster',
    primaryCTA:'Zobacz realizacje',secondaryCTA:'Omów projekt',
  },
  en:{
    heroTitle:'From an idea\nto a working\nproduct.',
    heroLead:'We design and build web applications, custom business systems and AI tools that automate everyday work.',
    heroEyebrow:'Software house  /  CodeMaster',
    primaryCTA:'Explore our work',secondaryCTA:'Discuss a project',
  },
}

export function heroCopy(settings:Settings,locale:Locale){
  const copy={...studioCopy[locale]}
  for(const key of Object.keys(copy) as (keyof typeof copy)[]){
    const value=settings[key].trim().replace(/\r\n/g,'\n')
    if(value&&value!==previous[locale][key])copy[key]=settings[key]
  }
  return copy
}
