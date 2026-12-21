'use client'

import { useLayoutEffect, type RefObject } from 'react'

type Screen = RefObject<HTMLDivElement | null>

// The CSS frames wrap the same two fixed-size HTML surfaces as the WebGL scene.
// Use fractional layout dimensions so resizing never opens a seam in the bezel.
export function StaticDevices({ desktop, mobile }: { desktop: Screen; mobile: Screen }) {
  useLayoutEffect(() => {
    const laptop = desktop.current
    const phone = mobile.current
    const stage = laptop?.parentElement
    if (!stage || !laptop || !phone) return
    const single = window.matchMedia('(max-width: 700px)')
    const resize = () => {
      const { width, height } = stage.getBoundingClientRect()
      if (!width || !height) return
      const scale = Math.min(width / 7.4, height / 4.3)
      function place(element: HTMLElement, size: number, x: number, y: number) {
        element.style.opacity = '1'
        element.style.transform = `translate(${x}px,${y}px) scale(${size}) translate(-50%,-50%)`
      }
      const laptopScale = single.matches ? Math.min(width / 1660, height / 1040) : (5.04 * scale) / 1440
      const phoneScale = single.matches ? Math.min(width / 430, height / 920) : (1.16 * scale) / 390
      place(
        laptop,
        laptopScale,
        width / 2 - (single.matches ? 0 : 0.85 * scale),
        height / 2 - 12 * laptopScale,
      )
      place(phone, phoneScale, width / 2 + (single.matches ? 0 : 2.85 * scale), height / 2)
    }
    const observer = new ResizeObserver(resize)
    observer.observe(stage)
    single.addEventListener('change', resize)
    resize()
    return () => {
      single.removeEventListener('change', resize)
      observer.disconnect()
      for (const screen of [laptop, phone]) {
        screen.style.removeProperty('opacity')
        screen.style.removeProperty('transform')
      }
    }
  }, [desktop, mobile])

  return null
}
