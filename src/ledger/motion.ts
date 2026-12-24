import {totalSpent} from './sample'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import type { RefObject } from 'react'
gsap.registerPlugin(ScrollTrigger)

type Settings={saving:number,choice:number,audio:RefObject<AudioContext|null>}
export type Playhead=Settings & {p:number, travel:number, still:boolean, small:boolean, x:number, y:number, low:boolean}
export const clamp=(x:number)=>Math.min(1,Math.max(0,x))
export const smooth=(x:number)=>clamp(x)**2*(3-2*clamp(x))
export const beat=(p:number,start:number,end:number)=>smooth((p-start)/(end-start))
export const mobile='(max-width:740px),(max-aspect-ratio:4/5)'
function rustle(audio:AudioContext|null){
  if(!audio)return
  const buffer=audio.createBuffer(1,Math.floor(audio.sampleRate*.42),audio.sampleRate)
  const channel=buffer.getChannelData(0)
  for(let i=0;i<channel.length;i++) channel[i]=(Math.random()-.5)*Math.sin(Math.PI*i/channel.length)**2*.058*(1+.5*Math.sin(i*.001))
  const source=audio.createBufferSource(),filter=audio.createBiquadFilter()
  filter.type='bandpass';filter.frequency.value=1850;source.buffer=buffer
  source.connect(filter).connect(audio.destination);source.start()
}
export function start(settings:Settings){
  const get=<T extends HTMLElement=HTMLElement>(selector:string)=>document.querySelector<T>(selector)!
  const sections=Array.from(document.querySelectorAll<HTMLElement>('.chapter'))
  const story=get('.story'),demo=get('#demo'),dashboard=get('.dashboard'),total=get('#total'),cue=get<HTMLAnchorElement>('#cue'),page=get('#page')
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const head:Playhead={...settings,p:0,travel:0,x:0,y:0,still:reduce.matches,small:matchMedia(mobile).matches,low:false}
  const lenis=new Lenis({lerp:.17,anchors:!head.still,smoothWheel:!head.still})
  const tick=(t:number)=>lenis?.raf(t*1000)
  gsap.ticker.add(tick)
  lenis?.on('scroll',ScrollTrigger.update)
  let stops:number[]=[],hold=0,prior=-1
  const measure=()=>{
    head.small=matchMedia(mobile).matches
    stops=sections.map(s=>s.offsetTop)
    hold=Math.max(0,sections[4].offsetHeight-sections[4].firstElementChild!.clientHeight)
    demo.style.setProperty('--scale',String(demo.clientWidth/1440))
  }
  measure()
  const cursor={position:0}
  function render(){
    const y=head.still?window.scrollY:cursor.position
    let i=0
    while(i<6 && y>=stops[i+1])i++
    const start=stops[i]+(i===4?hold:0)
    const span=stops[i+1]-start
    const p=i===6?6:i+clamp((y-start)/(.86*span))
    head.travel=clamp((y-stops[4])/(hold||1))
    head.p=head.still?Math.round(p):p
    const current=Math.round(p)
    get("#world").style.opacity=String(head.still?1-beat(Math.abs(p-current),.35,.5):1)
    if(prior!==current){
      if(prior>=0)rustle(settings.audio.current)
      prior=current
      story.dataset.dark=String((settings.choice===1 && current!==4 && current!==6)||current===5)
      page.textContent='0'+(1+current)
      cue.setAttribute('aria-label',current===6?'Back to top':'Next chapter')
      cue.href='#'+sections[(current+1)%7].id
      cue.querySelector('span')!.textContent=current===6?'Back to top':'Scroll to explore'
      if(current>=2&&!demo.firstChild){
        const frame=document.createElement('iframe')
        frame.src='/welcome/dashboard-demo/index.html'
        frame.title='Sample Hisabo dashboard';frame.tabIndex=-1;frame.setAttribute('inert','')
        demo.append(frame)
      }
    }
    sections.forEach((s,index)=>{
      const d=p-index
      const show=head.still?1-beat(Math.abs(d),.34,.51):beat(d,-.24,-.025)*(1-beat(d,.08,.34))
      s.style.setProperty('--show',String(show))
      s.inert=show<.05
    })
    const amount=Math.round(totalSpent*beat(head.p,1.68,2))
    if(p>=1.6&&p<=2.5&&total.dataset.value!==String(amount)){
      total.dataset.value=String(amount)
      total.textContent='$'+amount.toLocaleString('en-US')
    }
    story.style.setProperty('--progress',(1+p)*100/7+'%')
    dashboard.style.opacity=String(beat(p,2.46,2.77)*(1-beat(p,3.1,3.48)))
    dashboard.style.transform='scale('+(head.still?1:.85+.15*beat(p,2.4,2.85))+')'
  }
  const tween=gsap.to(cursor,{position:()=>stops[6],ease:'none',onUpdate:render,scrollTrigger:{
    start:0,end:()=>stops[6],scrub:.6,invalidateOnRefresh:true,onRefreshInit:measure,onRefresh:render
  }})
  if(location.hash){
    const target=sections.find(s=>s.id===location.hash.slice(1))
    if(target)lenis.scrollTo(target,{immediate:true})
  }
  render()
  const move=(e:PointerEvent)=>{head.x=e.clientX/innerWidth*2-1;head.y=1-e.clientY/innerHeight*2}
  const resize=()=>ScrollTrigger.refresh()
  const control=get<HTMLButtonElement>('#motion')
  function setMotion(still:boolean){
    head.still=still
    control.title=still?'Play motion':'Pause motion'
    control.setAttribute('aria-label',control.title)
    story.dataset.still=String(still)
    lenis.options.smoothWheel=!still
    lenis.options.anchors=!still
    render()
  }
  const change=()=>setMotion(reduce.matches)
  control.onclick=()=>setMotion(!head.still)
  change()
  window.addEventListener('pointermove',move)
  window.addEventListener('resize',resize)
  reduce.addEventListener('change',change)
  let dispose:(()=>void)|undefined,alive=true
  Object.defineProperty(head,'saving',{get:()=>settings.saving})
  void import('./world').then(({mount})=>{if(alive)dispose=mount(get('#world'),head)})
  return ()=>{alive=false;document.body.style.cursor="";dispose?.();gsap.ticker.remove(tick);lenis?.destroy();tween.scrollTrigger?.kill();tween.kill()
    control.onclick=null;window.removeEventListener('pointermove',move);window.removeEventListener('resize',resize);reduce.removeEventListener('change',change)}
}
