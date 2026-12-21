'use client'
import {useEffect, useRef} from 'react'
import {useMotion} from './MotionProvider'
import {useReducedMotion} from '@/hooks/useReducedMotion'

/** One shared, low-frequency star field. Deterministic positions avoid resize flashes. */
export function CosmicBackground(){
  const ref=useRef<HTMLCanvasElement>(null)
  const {paused}=useMotion()
  const reduced=useReducedMotion()
  useEffect(()=>{
    const canvas=ref.current
    const ctx=canvas?.getContext('2d')
    if(!canvas || !ctx) return
    const animated=!paused&&!reduced
    let w=0,h=0,count=0,frames=0,last=0,raf=0
    function draw(time:number){
      if(!ctx||!canvas)return
      ctx.clearRect(0,0,w,h)
      ctx.fillStyle='#d9f4d0'
      for(let i=1;i<=count;i++){
        const angle=i*13.7+time*.00054
        const x=((i*.618034)%1)*w+3*sin(angle*.42)
        const y=((i*.414214)%1)*h+3*cos(angle*.65)
        const r=i%8===0?1.7:1
        ctx.globalAlpha=.27+.18*cos(angle)
        ctx.fillRect(x,y,r,r)
      }
      if(frames<4)canvas.dataset.frames=String(++frames)
    }
    const {sin,cos}=Math
    function resize(){
      if(!canvas||!ctx)return
      w=canvas.clientWidth;h=canvas.clientHeight
      const dpr=Math.min(devicePixelRatio,1.35)
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
      ctx.setTransform(dpr,0,0,dpr,0,0)
      count=Math.min(180,Math.max(52,Math.round(w*h/6700)))
      canvas.dataset.starCount=String(count)
      draw(0)
    }
    function tick(time:number){
      if(time-last>75){draw(time);last=time}
      raf=requestAnimationFrame(tick)
    }
    function sync(){
      cancelAnimationFrame(raf)
      if(!document.hidden&&animated)raf=requestAnimationFrame(tick)
    }
    const ro=new ResizeObserver(resize)
    ro.observe(canvas)
    sync()
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      ro.disconnect()
      cancelAnimationFrame(raf)
      document.removeEventListener('visibilitychange',sync)
    }
  },[paused,reduced])
  return <canvas className="cosmic-background" aria-hidden="true" ref={ref}/>
}
