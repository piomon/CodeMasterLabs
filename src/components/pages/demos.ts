import type {Locale, VisualStyle} from '@/types/site'
import type {DemoKind} from '@/lib/demo-state'

const products: Record<VisualStyle, DemoKind> = {
  dashboard: 'operations', ai: 'approval', mobile: 'commerce', web: 'client-portal',
}

export function demoHref(locale: Locale, style: VisualStyle) {
  return `${locale === 'en' ? '/en' : ''}/demos/${products[style] || products.dashboard}`
}
