'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useMotion } from '../animation/MotionProvider'
import type { Locale } from '@/types/site'
import type { DeviceScene } from './device-scene'
import { useStaticDevices } from '@/hooks/useStaticDevices'
import { StaticDevices } from './StaticDevices'
import { PhoneScreen } from './PhoneScreen'

type Props = { locale: Locale; desktop: ReactNode; mobile: ReactNode }

export function DeviceViewport({ locale, desktop, mobile }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const laptopScreen = useRef<HTMLDivElement>(null)
  const phoneScreen = useRef<HTMLDivElement>(null)
  const scene = useRef<DeviceScene | null>(null)
  const { paused, reduced } = useMotion()
  const staticMotion = paused || reduced
  const motionRef = useRef(staticMotion)
  const [opened, setOpened] = useState(false)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(true)
  const lightweight = useStaticDevices()
  const flat = lightweight || failed
  const pl = locale === 'pl'

  useEffect(() => {
    motionRef.current = staticMotion
    scene.current?.setReducedMotion(staticMotion)
  }, [staticMotion])

  useEffect(() => {
    const element = host.current
    const desktop = laptopScreen.current
    const mobile = phoneScreen.current
    if (flat || !element || !desktop || !mobile) return
    setLoading(true)
    setOpened(false)
    let cancelled = false
    const load = async () => {
      const { createDeviceScene } = await import('./device-scene')
      if (cancelled) return
      const instance = createDeviceScene(element, {
        desktop,
        mobile,
        reduced: motionRef.current,
        onOpen: () => {
          if (!cancelled) setOpened(true)
        },
        onError: () => {
          if (!cancelled) setFailed(true)
        },
      })
      scene.current = instance
      instance.setReducedMotion(motionRef.current)
      setLoading(false)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return
        observer.disconnect()
        void load().catch(() => {
          if (!cancelled) setFailed(true)
        })
      },
      { rootMargin: '350px' },
    )
    observer.observe(element)
    return () => {
      cancelled = true
      observer.disconnect()
      scene.current?.dispose()
      scene.current = null
    }
  }, [flat])

  // Keep the actual pages mounted while changing renderer, including rotation
  // on a tablet and WebGL loss. Local forms and scroll positions then survive.
  return (
    <div
      className={`device-viewport ${flat ? 'static-devices' : 'device-experience'}${failed ? ' showcase-fallback' : ''}`}
      role="group"
      aria-label={pl ? 'Podgląd projektu na laptopie i telefonie' : 'Laptop and phone project previews'}
      data-scene-open={flat || opened}
      data-renderer={flat ? 'static' : 'webgl'}
      data-device-opened={flat || opened}
    >
      {!flat && <div className="device-scene-host" ref={host} aria-hidden="true" />}
      <div ref={laptopScreen} className="device-html device-html-desktop" inert={!flat && !opened}>
        <div className="device-display-content">{desktop}</div>
      </div>
      <div ref={phoneScreen} className="device-html device-html-mobile" inert={!flat && !opened}>
        <div className="device-display-content">
          <PhoneScreen>{mobile}</PhoneScreen>
        </div>
      </div>
      {flat && <StaticDevices desktop={laptopScreen} mobile={phoneScreen} />}
      {!flat && loading && (
        <div className="device-loading" role="status">
          {pl ? 'Ładowanie podglądu…' : 'Loading preview…'}
        </div>
      )}
      {!flat && !opened && !loading && (
        <button className="device-open-button" onClick={() => scene.current?.open()}>
          {pl ? 'Przewiń, aby otworzyć — lub kliknij' : 'Scroll to open — or click'}{' '}
          <span aria-hidden="true">↓</span>
        </button>
      )}
      {failed && (
        <span className="sr-only">
          {pl
            ? 'Podgląd bez 3D — przeglądarka nie udostępniła WebGL. Wszystkie projekty pozostają dostępne.'
            : 'WebGL unavailable. All projects are available in the flat preview.'}
        </span>
      )}
    </div>
  )
}
