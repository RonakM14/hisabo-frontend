import {categories,totalSpent,targetMonth} from './sample'
import "@fontsource-variable/fraunces/standard.css"
import "@fontsource-variable/fraunces/standard-italic.css"
import "@fontsource-variable/inter-tight"
import "@fontsource-variable/jetbrains-mono"
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { Pause, Play, ArrowDown, ArrowUp, ArrowUpRight, Volume2, VolumeX } from 'lucide-react'
import { CTA, PinnedSection, RevealText, Scene } from './components'
import { start } from './motion'
import './tokens.css'
import './page.css'

document.title='Hisabo · Your money, finally legible'
document.documentElement.removeAttribute('data-theme')
const editions=['Linen','Dusk','Folio']
const choice = Math.max(0,editions.findIndex(name=>name.toLowerCase()===new URLSearchParams(location.search).get('edition')))
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0})
const month=new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric'})
const firstVisit=(()=>{try{if(sessionStorage.getItem('hisabo.intro'))return false;sessionStorage.setItem('hisabo.intro','1');return true}catch{return false}})()

function Story(){
  const [saving,setSaving]=useState(1250)
  const [sound,setSound]=useState(false)
  const audio=useRef<AudioContext|null>(null)
  const state=useRef({saving,choice,audio})
  state.current.saving=saving
  useEffect(()=>start(state.current),[])
  const date=targetMonth(new Date(),saving)
  return <div className={'story edition-'+choice} data-dark={choice===1}>
    <div className="paper" aria-hidden="true"/>
    <div id="world" aria-hidden="true"/>
    <div className="dashboard" aria-hidden="true"><div id="demo"/></div>
    <header className="frame">
      <a className="brand" href="#begin" aria-label="Hisabo home">
        <svg width="38" height="38" viewBox="0 0 40 40" fill="currentColor" aria-hidden="true"><path d="M2 8Q10 8 19 15V35Q11 29 2 29ZM38 8Q30 8 21 15V35Q29 29 38 29Z"/><path d="M9 3Q16 4 20 9Q24 4 31 3V7Q25 8 20 12Q15 8 9 7Z" fill="var(--gold)"/></svg>Hisabo</a>
      <nav><a href="#sort">Spending</a><a href="#home">Home planning</a><a href="#privacy">Privacy</a></nav>
      <div className="tools">
        <button id="motion" aria-label="Pause motion" title="Pause motion">
          <Play size={16}/><Pause size={16}/>
        </button>
        <button aria-label="Paper sounds" title={sound?'Mute paper sounds':'Enable paper sounds'} aria-pressed={sound} onClick={()=>{
          if(audio.current){void audio.current.close();audio.current=null}
          else {audio.current=new AudioContext();void audio.current.resume()}
          setSound(!sound)
        }}>{sound?<Volume2 size={17}/>:<VolumeX size={17}/>}</button>
        <CTA compact/>
      </div>
    </header>
    <main>
      <Scene id="begin">
        <div className="kicker">Budgeting &amp; mortgage planning</div>
        <RevealText hero lines={['Where did',<>it <em>all go?</em></>]}/>
        <p>Your money, finally legible.<br/>Your data never leaves your computer.</p>
        <CTA/>
      </Scene>
      <Scene id="mess">
        <div className="kicker">Everyday spending</div>
        <RevealText lines={['Money leaves in','a thousand',<em>small ways.</em>]}/>
        <p>The weekly shop. A coffee on the way to work. A subscription you meant to cancel.</p>
      </Scene>
      <Scene id="sort">
        <div className="kicker">One month, sorted</div>
        <RevealText lines={['Give every dollar',<em>a place.</em>]}/>
        <p>Group your spending by category. See what adds up without another spreadsheet formula.</p>
        <div className="sum">Spent this month <output id="total">{money.format(totalSpent)}</output></div>
        <ul>{categories.map(({label,amount})=><li key={label}>{label} <b>{money.format(amount)}</b></li>)}</ul>
      </Scene>
      <Scene id="clarity">
        <div className="kicker">Your monthly ledger</div>
        <RevealText lines={['The whole month,',<em>in plain sight.</em>]}/>
        <p>See what came in, what went out, and what you can set aside for a home.</p>
        <a className="sample" href="/welcome/dashboard-demo/index.html">Explore the sample <ArrowUpRight size={18}/></a>
      </Scene>
      <PinnedSection id="home">
        <div className="kicker">The path home</div>
        <RevealText lines={['How soon could',<em>you move in?</em>]}/>
        <p>Imagine you need another <b>$30,000</b> for a down payment. Try a different monthly amount.</p>
        <div className="slider">
          <label htmlFor="savings">Monthly savings <output>{money.format(saving)}</output></label>
          <input id="savings" type="range" min="250" max="3250" step="50" value={saving} aria-valuetext={money.format(saving)+' per month'} onChange={e=>setSaving(+e.target.value)} style={{backgroundSize:((saving-250)/30)+'% 100%'}}/>
          <div>Down payment ready <output aria-live="polite">{month.format(date)}</output></div>
        </div>
      </PinnedSection>
      <Scene id="privacy">
        <div className="kicker">Private by design</div>
        <RevealText lines={['Stored on your','computer.',<em>Not ours.</em>]}/>
        <p>Your budget and mortgage plans stay in local files. You choose where to keep your backups.</p>
      </Scene>
      <Scene id="invitation">
        <div className="kicker">A fresh page</div>
        <RevealText lines={['Your money,',<em>finally legible.</em>]}/>
        <p>Start with this month. Plan for the next one.</p>
        <CTA/><a href="/welcome/dashboard-demo/index.html" className="sample">See a sample month <ArrowUpRight size={18}/></a>
      </Scene>
    </main>
    <footer className="frame">
      <a id="cue" href="#mess"><ArrowDown size={17}/><ArrowUp size={17}/><span>Scroll to explore</span></a>
      <div className="editions" aria-label="Preview designs">{editions.map((name,i)=><a key={name} aria-current={choice===i?'page':undefined} href={'/ledger?edition='+name.toLowerCase()}><i/>{name}</a>)}<a href="/welcome/index.html">Original</a></div>
      <div className="progress"><b id="page">01</b><i/><b>07</b></div>
    </footer>
    {firstVisit&&<div className="loader" aria-hidden="true"><i/>Hisabo</div>}
  </div>
}
const root=createRoot(document.getElementById('root')!)
root.render(<Story/>)
if(import.meta.hot) import.meta.hot.dispose(()=>root.unmount())
