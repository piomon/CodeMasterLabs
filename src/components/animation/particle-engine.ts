/** A lightweight sweep of points over the last line. The DOM is always legible. */
export function createParticleTypography(canvas:HTMLCanvasElement,heading:HTMLElement){
  const stage=heading.parentElement
  const line=heading.querySelector<HTMLElement>('[data-particle-line]:last-child')
  const ctx=canvas.getContext('2d')
  if(!stage||!ctx||!line)return ()=>{}
  let points:number[][]=[], raf=0, frame=0, start=0, last=0, visible=false,disposed=false
  const layout=()=>{
    if(disposed || !line.offsetWidth || !line.offsetHeight)return
    const dpr=Math.min(window.devicePixelRatio,1.65)
    const w=canvas.width=Math.ceil(line.offsetWidth*dpr)
    const h=canvas.height=Math.ceil(line.offsetHeight*dpr)
    const css=getComputedStyle(line)
    ctx.font=css.fontWeight+' '+parseFloat(css.fontSize)*dpr+'px '+css.fontFamily
    ctx.letterSpacing=parseFloat(css.letterSpacing)*dpr+'px'
    const text=line.textContent||''
    const metrics=ctx.measureText(text)
    // Keep multi-line custom headings sharp by letting the browser do all wrapping.
    if(metrics.width>w+2){points=[];return}
    const left=css.textAlign==='center'?(w-metrics.width)/2:0
    const ascent=metrics.fontBoundingBoxAscent||metrics.actualBoundingBoxAscent
    const descent=metrics.fontBoundingBoxDescent||metrics.actualBoundingBoxDescent
    ctx.fillText(text,left,(h+ascent-descent)/2)
    const mask=ctx.getImageData(0,0,w,h).data
    points=[]
    const step=Math.max(2,Math.floor(w/200))
    for(let i=0;i<w;i+=step)for(let j=0;j<h;j+=step){
      if(mask[(j*w+i)*4+3]>130)points.push([i,j])
    }
    ctx.clearRect(0,0,w,h)
    canvas.dataset.count=String(points.length)
    start=performance.now()
    sync()
  }
  const draw=(now:number)=>{
    if(!ctx||!stage||disposed)return
    if(now-last>42){
      const seconds=(now-start)*.001
      ctx.clearRect(0,0,canvas.width,canvas.height)
      ctx.fillStyle='#f6ffe9'
      const sweep=((seconds%6)/2)*canvas.width
      for(const [x,y] of points){
        const distance=Math.abs(x-sweep)
        ctx.globalAlpha=.26+.68*Math.max(0,1-distance/70)
        ctx.fillRect(x,y,2,2)
      }
      last=now
      if(frame<4){
        canvas.dataset.frames=String(++frame)
        stage.dataset.particles='ready'
      }
    }
    raf=requestAnimationFrame(draw)
  }
  function sync(){
    cancelAnimationFrame(raf)
    if(!disposed&&points.length&&visible&&!document.hidden)raf=requestAnimationFrame(draw)
  }
  const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()})
  const ro=new ResizeObserver(layout)
  io.observe(line)
  ro.observe(line)
  document.addEventListener('visibilitychange',sync)
  void document.fonts.ready.then(layout)
  return ()=>{
    disposed=true
    io.disconnect()
    ro.disconnect()
    cancelAnimationFrame(raf)
    document.removeEventListener('visibilitychange',sync)
    stage.removeAttribute('data-particles')
    ctx.clearRect(0,0,canvas.width,canvas.height)
  }
}
