'use client'

import {useEffect, useRef} from 'react'
import {useReducedMotion} from '@/hooks/useReducedMotion'
import {useMotion} from './MotionProvider'

// A closed 2:3 torus knot. Each cross-section projects to an ellipse.
// Sorting the rings in depth keeps occlusion independent of the viewing angle.
const tau = 2 * Math.PI
const {cos, sin} = Math
function sample(t: number, pitch: number, yaw: number, roll: number) {
  const radius = 1.77 + .76 * cos(3*t)
  const x = radius * cos(2*t)
  const y = radius * sin(2*t)
  const z = .98 * sin(3*t)
  const a = x * cos(yaw) + z * sin(yaw)
  const b = z * cos(yaw) - x * sin(yaw)
  const c = y * cos(pitch) - b * sin(pitch)
  return {
    x: a * cos(roll) - c * sin(roll),
    y: a * sin(roll) + c * cos(roll),
    z: b * cos(pitch) + y * sin(pitch),
  }
}

function paint(ctx: CanvasRenderingContext2D, time: number, x: number, y: number) {
  const roll = -.55 + sin(time * .23) * .17
  const pitch = .29 + .23 * cos(time*.35) + .42*y
  const yaw = -.31 + .28 * sin(time*.37) + .48*x
  const count = 354
  const rings = Array.from({length: count}, (_, i) => {
    const t = tau * i / count
    const here = sample(t, pitch, yaw, roll)
    const next = sample(t + .001, pitch, yaw, roll)
    const dx = next.x - here.x, dy = next.y - here.y, dz = next.z - here.z
    const tilt = Math.abs(dz) / Math.hypot(dx, dy, dz)
    const r = .61 + .09 * cos(3*t - time*.62)
    return {...here, t, r, angle: Math.atan2(dy,dx), tilt}
  }).sort((a,b) => a.z-b.z)

  const side = ctx.canvas.width
  const unit = side / 6.85
  ctx.clearRect(0,0,side,side)
  ctx.save()
  ctx.translate(side*.5,side*.5)
  ctx.scale(unit, unit)
  // Two tones of light travel independently along the machined edges.
  for (const ring of rings) {
    const {x:cx, y:cy, z, t, angle, r, tilt} = ring
    const shade = Math.min(1,Math.max(.16,.65 + z*.32))
    const ray = cos(t*4 - time*.85) * .24
    const pulse = Math.pow(.5 + .5*cos(t*3 - time*.92), 10)
    const grad = ctx.createLinearGradient(cx-r*.77, cy-r*.7, cx+r*.77,cy+r*.7)
    grad.addColorStop(0, '#f4ffe4')
    grad.addColorStop(.21+ray*.5, '#b8ff6d')
    grad.addColorStop(.50+ray*.56, '#51723e')
    grad.addColorStop(.72+ray*.6, '#93d950')
    grad.addColorStop(1, '#e4ffb2')
    ctx.beginPath()
    ctx.ellipse(cx, cy, r*tilt+.005, r, angle, 0, tau)
    ctx.fillStyle = '#090e0a'
    ctx.globalAlpha = .46
    ctx.fill()
    ctx.globalAlpha = Math.min(1, shade * (.77 + .42*pulse))
    ctx.strokeStyle = grad
    ctx.lineWidth = .011 + .006 * pulse
    ctx.stroke()
  }
  ctx.restore()
}

export function Sculpture() {
  const ref = useRef<HTMLCanvasElement>(null)
  const {paused} = useMotion()
  const reduced = useReducedMotion()
  const elapsed = useRef(0)
  useEffect(() => {
    const canvas=ref.current
    const ctx=canvas?.getContext('2d')
    if(!canvas || !ctx) return
    let visible=false, frame=0, last=0
    let x=0,y=0,targetX=0,targetY=0
    function render() {
      if(!canvas || !ctx) return
      const w=Math.min(1450, Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2)))
      if(!w) return
      if(canvas.width!==w) canvas.width=canvas.height=w
      paint(ctx,elapsed.current,x,y)
      if (!canvas.dataset.painted) canvas.dataset.painted = "true"
    }
    function tick(now:number) {
      if(!last || now-last>=1000/30-1){
        elapsed.current+=last ? Math.min(60,now-last)/1000 : 0
        last=now
        x+=(targetX-x)*.09
        y+=(targetY-y)*.09
        render()
      }
      frame=requestAnimationFrame(tick)
    }
    const sync=()=>{
      cancelAnimationFrame(frame)
      last=0
      if(!document.hidden && visible && !reduced && !paused) frame=requestAnimationFrame(tick)
    }
    const move=(e:PointerEvent)=>{
      if(e.pointerType!=='mouse')return
      targetX=e.offsetX/canvas.clientWidth-.5
      targetY=e.offsetY/canvas.clientHeight-.5
    }
    const reset=()=>{targetX=targetY=0}
    const size=new ResizeObserver(render)
    const view=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
    size.observe(canvas)
    view.observe(canvas)
    document.addEventListener('visibilitychange',sync)
    canvas.addEventListener('pointermove',move)
    canvas.addEventListener('pointerleave',reset)
    return ()=>{
      cancelAnimationFrame(frame)
      size.disconnect()
      view.disconnect()
      document.removeEventListener('visibilitychange',sync)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerleave',reset)
    }
  },[paused,reduced])
  return <div className="sculpture" aria-hidden="true">
    <canvas ref={ref} width="720" height="720"/>
    <i/><i/><i/><i/>
  </div>
}
