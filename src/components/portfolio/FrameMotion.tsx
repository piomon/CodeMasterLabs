'use client'

import {useEffect} from 'react'

/** Apply the studio controls after hydration, including in an inactive tab. */
export function FrameMotion(){
  useEffect(()=>{
    const frame=window.frameElement
    if(!frame)return
    const root=document.documentElement
    const apply=()=>{root.dataset.motion=frame.getAttribute('data-motion')==='off'?'off':'on'}
    const observer=new MutationObserver(apply)
    observer.observe(frame,{attributes:true,attributeFilter:['data-motion']})
    apply()
    frame.dispatchEvent(new Event('cm:preview-ready'))
    return ()=>{
      observer.disconnect()
      delete root.dataset.motion
    }
  },[])
  return null
}
