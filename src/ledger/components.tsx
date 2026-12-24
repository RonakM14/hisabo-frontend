import { useRef, type ReactNode } from 'react'
import { ArrowUpRight } from 'lucide-react'

export function RevealText({lines, hero}: {lines: ReactNode[], hero?: boolean}) {
  const Heading = hero ? 'h1' : 'h2'
  return <Heading>{lines.map((line,i) => <span className="mask" key={i}><span style={{animationDelay: i*110+'ms'}}>{line}</span></span>)}</Heading>
}
export function CTA({compact=false}: {compact?:boolean}) {
  const link = useRef<HTMLAnchorElement>(null)
  return <a ref={link} className={compact?'entry':'cta'} href="/overview"
    onPointerMove={e=>{
      if(e.pointerType!=='mouse'||matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const b=e.currentTarget.getBoundingClientRect()
      e.currentTarget.style.translate = ((e.clientX-b.left-b.width/2)*.08)+'px '+((e.clientY-b.top-b.height/2)*.16)+'px'
    }} onPointerLeave={()=>link.current?.style.removeProperty('translate')}>
    Open your ledger <ArrowUpRight size={compact?17:21} strokeWidth={1.6}/></a>
}
type SceneProps = {id:string, children:ReactNode, pinned?:boolean}
export function Scene({id,children,pinned}:SceneProps) {
  return <section id={id} className={pinned?'chapter pinned':'chapter'}>
    <div className="stage"><div className="frame"><div className="copy">{children}</div></div></div>
  </section>
}
export function PinnedSection(props:SceneProps) {return <Scene {...props} pinned/>}
