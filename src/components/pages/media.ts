import {serverURL} from '@/lib/metadata'
import type {Media, ID} from '@/types/site'

/** Payload can return an absolute canonical URL. Next Image expects local paths. */
export function localMedia(image: Media | ID | undefined | null) {
  if (!image || typeof image !== 'object' || !image.url) return null
  try {
    const source = new URL(image.url, serverURL)
    if (source.origin !== new URL(serverURL).origin ||
      !/^\/api\/media\/file\/[^/]+$/i.test(source.pathname) ||
      /[/\\]/.test(decodeURIComponent(source.pathname.slice('/api/media/file/'.length)))) return null
    return {url: source.pathname, alt: image.alt}
  } catch {
    return null
  }
}
