import { createRoot } from 'react-dom/client'
import { useState, useRef, useEffect } from 'react'
import { ArrowRight, ArrowUpRight, ArrowDown, Play, Pause, ChevronLeft, ChevronRight, ChevronDown, ShieldCheck, Check, LockKeyhole, House, BadgeDollarSign } from 'lucide-react'
import { AnimatePresence, motion, MotionConfig, useScroll, useTransform, useReducedMotion } from 'motion/react'
import { Paydays, Toolkit } from './Sections'
import { Demo, Savings, Payoff, Enter, Art, tabs, ease } from './Demos'
import '@fontsource-variable/inter-tight'
import '@fontsource-variable/fraunces/standard.css'
import '@fontsource-variable/fraunces/standard-italic.css'
import '@fontsource-variable/jetbrains-mono'
import './inside.css'
import './sections.css'
import './films.css'
import { dollars, snapshot, gap } from './model'

import { designs, designUrl as url } from './designs'

const requested=new URLSearchParams(location.search).get('view')
const design=Math.max(0,designs.findIndex(d=>d.name.toLowerCase()===requested))
const scrollToId=(id:string)=>document.getElementById(id)?.scrollIntoView({
  behavior:document.querySelector('.inside')?.getAttribute('data-motion')==='false'?'instant':'smooth'
})
document.title='Hisabo · '+designs[design].name
document.documentElement.removeAttribute('data-theme')
document.querySelector('meta[name="theme-color"]')?.setAttribute('content',designs[design].color)

function Switcher(){
  const [open,setOpen]=useState(false)
  const container=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    const close=(e:PointerEvent)=>{if(!container.current?.contains(e.target as Node))setOpen(false)}
    window.addEventListener('pointerdown',close)
    return ()=>window.removeEventListener('pointerdown',close)
  },[])
  return <div className="switcher" ref={container} onKeyDown={e=>{if(e.key==='Escape')setOpen(false)}}>
    <a href={url(design-1)} aria-label="Previous design"><ChevronLeft/></a>
    <button aria-expanded={open} onClick={()=>setOpen(!open)}>0{design+1} / 0{designs.length} · {designs[design].name} <ChevronDown/></button>
    <a href={url(design+1)} aria-label="Next design"><ChevronRight/></a>
    {open&&<div className="choices">{designs.map(({name},i)=><a href={url(i)} key={name}>{name}{i===design&&<Check/>}</a>)}
      <a href="/inside/compare">Compare designs</a><a href="/ledger">Ledger edition</a><a href="/welcome/index.html">Original page</a></div>}
  </div>
}

function Open(){
  return <a className="open" href="/overview">Open your ledger <ArrowUpRight/></a>
}
function Hero({explore,animate}:{explore:(i:number)=>void,animate:boolean}){
  const {scrollY}=useScroll()
  const left=useTransform(scrollY,[0,480],[0,-94])
  const right=useTransform(scrollY,[0,480],[0,75])
  const turn=useTransform(scrollY,[0,460],[0,17])
  const reverse=useTransform(turn,t=>-t)
  const zoom=useTransform(scrollY,[0,560],[1,.8])
  if(design===1)return <div className="journey-hero wrap">
    <div className="words"><div className="eyebrow"><House/> A household money planner</div>
      <h1>From payday <br/>to your own <br/><em>front door.</em></h1>
      <p>Track spending, save for a down payment, and see how a mortgage fits your monthly budget.</p>
      <div className="actions"><Open/><button className="text-link" onClick={()=>scrollToId('story')}>Follow the money <ArrowDown/></button></div>
    </div>
    <motion.div className="poster" style={animate?{scale:zoom,rotateY:reverse,transformPerspective:1100}:{}} initial={{opacity:0,y:36}} animate={{opacity:1,y:0}} transition={{duration:.8,ease}}>
      <svg viewBox="0 0 600 600" aria-hidden="true"><motion.path d="M38 190 C9 30 384 0 529 179 S551 568 224 537 S43 397 118 414" fill="none" stroke="#6b8d62" strokeWidth="2" strokeDasharray="6 8" initial={{pathLength:0}} animate={{pathLength:1}} transition={{duration:1.2,ease}}/></svg>
      <Art name="goal-home" priority/>
      <motion.button style={animate?{y:left}:{}} className="note n1" onClick={()=>explore(0)}><BadgeDollarSign/><span>Left after spending<strong>$4,800</strong></span></motion.button>
      <motion.button style={animate?{y:right}:{}} className="note n2" onClick={()=>explore(2)}><span>Down payment <strong>$18,000 <small>of $30,000</small></strong><i/></span></motion.button>
    </motion.div>
  </div>
  return <div className="center-hero wrap">
    <div className="float-left"><motion.div style={animate?{y:left,rotate:reverse}:{}}><Art name="overview-income" priority/></motion.div></div>
    <div className="float-right"><motion.div style={animate?{y:right,rotate:turn}:{}}><Art name="goal-home" priority/></motion.div></div>
    <motion.div className="words" initial={{opacity:0,y:18}} animate={{opacity:1,y:0}} transition={{duration:.65,ease}}>
      <div className="eyebrow"><LockKeyhole/> Your data stays on your computer</div>
      <h1>Your money, <em>in one place.</em></h1>
      <p>Track spending, set a monthly budget, and plan your mortgage. <br/>See what’s left for the goals you share.</p>
      <div className="actions"><Open/><button className="text-link" onClick={()=>explore(0)}>Try a sample month <ArrowDown/></button></div>
    </motion.div>
  </div>
}

function FilmHero({explore,animate,toggle}:{
  explore:(i:number)=>void, animate:boolean, toggle:()=>void
}){
  const home=design===3
  const film=home?'build':'flow'
  const video=useRef<HTMLVideoElement>(null)
  const [playing,setPlaying]=useState(false)
  const [visible,setVisible]=useState(false)
  const [failed,setFailed]=useState(false)
  const month=snapshot(5)
  const figures=home
    ? [['Goal',30000],['Saved',30000-gap],['To go',gap]] as const
    : [['Income',month.income],['Spent',month.spent],['Left over',month.left]] as const

  useEffect(()=>{
    let inView=false
    const update=()=>setVisible(inView && !document.hidden)
    const observer=new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting
      update()
    })
    document.addEventListener('visibilitychange',update)
    observer.observe(video.current!)
    return ()=>{
      document.removeEventListener('visibilitychange',update)
      observer.disconnect()
    }
  },[])
  useEffect(()=>{
    const element=video.current!
    if(animate && visible) void element.play().catch(error=>{if(error.name!=='AbortError') setFailed(true)})
    else element.pause()
  },[animate,visible])

  function playback(){
    if(!animate || playing) toggle()
    else {
      if(failed) video.current?.load()
      void video.current?.play().catch(()=>setFailed(true))
    }
  }
  return <section className="film-hero wrap">
    <div className="film-copy">
      <div className="eyebrow"><LockKeyhole/> Your data stays on your computer</div>
      <h1>{home?<>A plan for<br/><em>your first home.</em></>:<>Where did it<br/><em>all go?</em></>}</h1>
      <p>{home?'Start with what you can save each month. See when you’ll have a down payment and how a mortgage fits your budget.':'See your income, spending and savings in one monthly budget. Find out what’s left for a home of your own.'}</p>
      <div className="actions"><Open/><button className="text-link" onClick={()=>explore(home?2:0)}>
        {home?'Try the savings goal':'See a sample month'} <ArrowDown/></button></div>
    </div>
    <figure className="film-stage">
      <video ref={video} muted playsInline loop preload="none" poster={'/films/'+film+'.jpg'}
        aria-hidden="true" onPlaying={()=>{setPlaying(true);setFailed(false)}} onPause={()=>setPlaying(false)}>
        <source media="(min-width: 2700px), (min-width: 1650px) and (min-resolution: 2dppx)" src={'/films/'+film+'3840.mp4'} type="video/mp4"/>
        <source media="(min-width: 1800px), (min-width: 1400px) and (min-resolution: 1.5dppx)" src={'/films/'+film+'2560.mp4'} type="video/mp4"/>
        <source media="(max-width: 680px)" src={'/films/'+film+'1280.mp4'} type="video/mp4"/>
        <source src={'/films/'+film+'1920.mp4'} type="video/mp4"/>
      </video>
      <figcaption>
        <div className="film-label">
          <span>{home?'Sample down payment':'November · Sample month'}</span>
          <button onClick={playback}>{playing?<Pause/>:<Play/>}{playing?'Pause film':failed?'Retry film':'Play film'}</button>
        </div>
        <dl>{figures.map(([label,value])=><div key={label}><dt>{label}</dt><dd>{dollars(value)}</dd></div>)}</dl>
      </figcaption>
    </figure>
    <div className="film-links">
      <a href={url(2)} aria-current={!home?'page':undefined}>Monthly budget</a>
      <a href={url(3)} aria-current={home?'page':undefined}>Home planning</a>
    </div>
  </section>
}

const steps=[
  ['Monthly budget','Where did it go?','Start with $8,200 in income. After $3,400 of spending, you have $4,800 to divide between savings and everything else.','page-budget'],
  ['Savings goals','When can we buy?','You’ve saved $18,000 toward a $30,000 down payment. Put away $1,000 each month and you’ll reach it in a year.','page-goals'],
  ['Mortgage planner','What if we pay more?','Compare the regular schedule with extra payments. See the months and interest you could save before committing.','page-mortgage']
]
function Journey({explore}:{explore:(n:number)=>void}){
  const [step,setStep]=useState(0)
  return <section id="story" className="journey wrap">
    <div className="sticky-art"><div className="step-visual"><AnimatePresence><motion.div key={step} initial={{opacity:0,y:20}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-20}} transition={{duration:.52,ease}}><Art name={steps[step][3]}/></motion.div></AnimatePresence></div><div>{steps.map(([name],i)=><button key={name} aria-pressed={i===step} onClick={()=>scrollToId('step'+i)}>0{i+1}</button>)}</div></div>
    <div>{steps.map(([title,heading,copy,art],i)=><motion.article key={title} id={'step'+i} onViewportEnter={()=>setStep(i)} viewport={{amount:.55}}>
      <Enter><Art name={art}/><div className="eyebrow">0{i+1} &nbsp; {title}</div><h2>{heading}</h2><p>{copy}</p>
      <button className="text-link" onClick={()=>explore(i+1)}>Try {tabs[i+1].toLowerCase()} <ArrowRight/></button></Enter>
    </motion.article>)}</div>
  </section>
}

function Tour({tab,setTab,animate}:{animate:boolean,tab:number,setTab:(i:number)=>void}){
  const node=useRef<HTMLElement>(null)
  const {scrollYProgress}=useScroll({target:node,offset:['start end','start 20%']})
  const still=!animate
  const scale=useTransform(scrollYProgress,[0,1],[.93,1])
  const rotateX=useTransform(scrollYProgress,[0,1],[8,0])
  return <section id="tour" ref={node} className="tour wrap">
    {design!==0&&<><div className="eyebrow">Interactive tour</div><h2>Look inside Hisabo.</h2></>}
    <motion.div style={still?{}:{scale,rotateX,transformPerspective:1500}}><Demo tab={tab} setTab={setTab}/></motion.div>
  </section>
}
function App(){
  const [tab,setTab]=useState(0)
  const reduced=useReducedMotion()
  const [motionOverride,setMotion]=useState<boolean>()
  const animate=motionOverride??!reduced
  function explore(i:number){setTab(i);scrollToId('tour')}
  return <MotionConfig reducedMotion={animate?"never":"always"}><div data-motion={animate} className={'inside variant-'+design}>
    <div className="opening">
      <header className="wrap"><a href={url(design)} className="logo"><img src="/favicon.svg" alt=""/>Hisabo</a>
        <nav><button onClick={()=>explore(1)}>Budgeting</button><button onClick={()=>explore(2)}>Savings goals</button><button onClick={()=>explore(3)}>Mortgage</button><a href="#private">Privacy</a></nav>
        <div className="header-actions"><button className="motion-control" aria-label={animate?'Pause motion':'Play motion'} title={animate?'Pause motion':'Play motion'} onClick={()=>setMotion(!animate)}>{animate?<Pause/>:<Play/>}</button><Open/></div>
      </header>
      {design>=2?<FilmHero explore={explore} animate={animate} toggle={()=>setMotion(!animate)}/>:<Hero explore={explore} animate={animate}/>}
    </div>
    <main>
      {design===1&&<Journey explore={explore}/>}
      <Tour animate={animate} tab={tab} setTab={setTab}/>
      <Paydays/>
      {design!==1&&<section className="feature wrap">
        <Enter><div className="eyebrow">Savings goals</div><h2>Put a date on your down payment.</h2>
          <p>How much can you set aside without stretching the rest of your budget? Move the slider to see what changes.</p>
          <a className="text-link" href="/plan/goals">Open savings goals <ArrowRight/></a></Enter>
        <Enter><Savings/></Enter>
      </section>}
      {design!==1&&<section className="feature reverse wrap">
        <Enter><div className="eyebrow">Mortgage planner</div><h2>See what an extra payment buys you.</h2>
          <p>Compare two payoff schedules side by side. See how much interest and time you could save.</p>
          <a className="text-link" href="/mortgage">Open mortgage planner <ArrowRight/></a></Enter>
        <Enter><Payoff/></Enter>
      </section>}
      <Toolkit/>
      <section id="private"><Enter><ShieldCheck/><h2>Your money stays yours.</h2>
        <p>Hisabo keeps your ledger and mortgage plans in local files on your computer. You choose where to back them up.</p>
        <div className="actions"><Open/><a className="text-link" href="/welcome/dashboard-demo/index.html">See a sample month <ArrowUpRight/></a></div>
      </Enter></section>
    </main>
    {!new URLSearchParams(location.search).has('preview')&&<Switcher/>}
  </div></MotionConfig>
}
const root=createRoot(document.getElementById('root')!)
function Example({initial}:{initial:number}){
  const [tab,setTab]=useState(initial)
  const still=useReducedMotion() || new URLSearchParams(location.search).get('motion')==='off'
  return <MotionConfig reducedMotion={still?'always':'never'}>
    <main className="inside" data-motion={!still}>
      <Demo tab={tab} setTab={setTab}/>
    </main>
  </MotionConfig>
}
const sample=new URLSearchParams(location.search).get('sample')
const initial=tabs.findIndex(label=>label.toLowerCase()===sample)
root.render(initial>=0 ? <Example initial={initial}/> : <App/>)
if(import.meta.hot)import.meta.hot.dispose(()=>root.unmount())
