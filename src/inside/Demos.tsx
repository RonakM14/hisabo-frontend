import { useState, type ReactNode } from 'react'
import { motion, AnimatePresence } from 'motion/react'
import { ChevronLeft, ChevronRight, LayoutDashboard, Wallet, Target, House, ArrowUpRight, CalendarDays } from 'lucide-react'
import { dollars, months, snapshot, savingsMonths, monthlyRoom, payment, principal, regular, schedule, duration } from './model'

export const tabs=['Overview','Budget','Goals','Mortgage']
const icons=[LayoutDashboard, Wallet, Target, House]
export const ease=[.22,1,.36,1] as const
export function Art({name,priority=false}:{name:string,priority?:boolean}){
  return <img src={'/illustrations/'+name+'.png'} alt="" draggable={false} loading={priority?'eager':'lazy'}/>
}
export function Enter({children}:{children:ReactNode}) {
  return <motion.div initial={{opacity:0,y:24}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.14}} transition={{duration:.68,ease}}>{children}</motion.div>
}

function Range({label,value,min,max,change}:{label:string,value:number,min:number,max:number,change:(n:number)=>void}){
  return <label className="range">
    <span>{label}<strong>{dollars(value)}</strong></span>
    <input type="range" min={min} max={max} step={50} value={value}
      aria-label={label} aria-valuetext={dollars(value)+' per month'}
      onChange={e=>change(e.target.valueAsNumber)}
      style={{backgroundSize:100*(value-min)/(max-min)+'% 100%'}}/>
  </label>
}

export function Savings(){
  const [amount,set]=useState(1000)
  const count=savingsMonths(amount)
  return <div className="savings">
    <div className="goal-head"><Art name="goal-home"/><div><small>Home down payment</small><h3>$18,000 <span>of $30,000</span></h3></div></div>
    <div className="meter" aria-label="60% saved"><i style={{width:'60%'}}/><i style={{width:amount/300+'%'}}/></div>
    <Range label="Monthly savings" min={250} max={3000} value={amount} change={set}/>
    <div className="pair" aria-live="polite"><div><small>Time to goal</small><strong>{count} months</strong></div>
      <div><small>Left each month</small><strong>{dollars(monthlyRoom-amount)}</strong></div></div>
    <small>Based on {dollars(monthlyRoom)} after expenses, with no interest.</small>
  </div>
}

function path(values:number[]){
  return values.map((b,i)=>(i?'L':'M')+(i*600/360).toFixed(2)+' '+(180-b/principal*175).toFixed(2)).join(' ')
}
export function Payoff({onChange}:{onChange?:(extra:number)=>void}){
  const [extra,set]=useState(300)
  const fast=schedule(extra)
  return <div className="payoff">
    <div className="pair" aria-live="polite">
      <div><small>Interest saved</small><strong>{dollars(regular.interest-fast.interest)}</strong></div>
      <div><small>Paid off sooner</small><strong>{duration(360-fast.months)}</strong></div>
    </div>
    <svg className="plot" viewBox="0 0 600 190" role="img" aria-label={'Loan balance falls to zero after '+duration(fast.months)}>
      <defs><linearGradient id={onChange?"hero-shade":"shade"} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".26"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
      {[5,48,92,136,180].map(y=><path key={y} d={'M0 '+y+'H600'} stroke="currentColor" opacity=".18"/>)}
      <path d={path(regular.balances)} stroke="currentColor" fill="none" strokeWidth="2.5" strokeDasharray="7 6" opacity=".6"/>
      <path d={path(fast.balances)+' V180 H0Z'} fill={onChange?"url(#hero-shade)":"url(#shade)"}/>
      <motion.path d={path(fast.balances)} stroke="currentColor" strokeWidth="4" fill="none" initial={{pathLength:0}} whileInView={{pathLength:1}} transition={{duration:.95,ease}} viewport={{once:true}}/>
      <circle cx={fast.months*600/360} cy="180" r="6" fill="currentColor"/>
    </svg>
    <div className="axis"><small>Today</small><small>10 years</small><small>20 years</small><small>30 years</small></div>
    <Range label="Extra principal each month" value={extra} min={0} max={1000} change={value=>{set(value);onChange?.(value)}}/>
    <small>Example loan of $320,000 at 6% fixed for 30 years. Regular principal and interest of {dollars(payment)} per month shown dashed.</small>
  </div>
}

function Budget(){
  const [limit,set]=useState(4000)
  const {items,spent}=snapshot(5)
  return <div className="budget">
    <div className="pair"><div><small>November spending</small><strong>{dollars(spent)}</strong></div>
      <div><small>{limit>=spent?'Left in budget':'Over budget'}</small><strong style={{color:limit<spent?'#ac4929':undefined}}>{dollars(Math.abs(limit-spent))}</strong></div>
    </div>
    <div className="alloc">{items.map(c=><i key={c.label} style={{background:c.color,width:c.amount/Math.max(limit,spent)*100+'%'}}/>)}</div>
    <Legend month={5}/>
    <Range label="Monthly budget" value={limit} change={set} min={2500} max={6000}/>
  </div>
}
function Legend({month}:{month:number}){
  return <ul className="legend">{snapshot(month).items.map(c=><li key={c.label}><i style={{background:c.color}}/>{c.label}<b>{dollars(c.amount)}</b></li>)}</ul>
}
function Overview(){
  const [month,setMonth]=useState(5)
  const {income,spent,left,items}=snapshot(month)
  let offset=0
  return <div className="overview">
    <div className="dash-title"><h3>Monthly overview</h3><div className="calendar">
      <button disabled={!month} aria-label="Previous month" onClick={()=>setMonth(month-1)}><ChevronLeft/></button>
      <CalendarDays/>{months[month]} 2026
      <button disabled={month===5} aria-label="Next month" onClick={()=>setMonth(month+1)}><ChevronRight/></button></div></div>
    <div className="metrics">
      {['Income received','Spent so far','Left after spending'].map((name,i)=><div key={name}>
        <div><small>{name}</small><strong key={month}>{dollars([income,spent,left][i])}</strong></div>
        <Art priority name={'overview-'+['income','spent','remaining'][i]}/>
      </div>)}
    </div>
    <div className="charts"><div>
      <h4>Income &amp; spending</h4>
      <div className="keys"><span>Income</span><span>Spending</span></div>
      <div className="bars">{months.map((m,i)=><button key={m} aria-label={'Show '+m} onClick={()=>setMonth(i)} aria-pressed={i===month}>
        {[snapshot(i).income,snapshot(i).spent].map((n,j)=><motion.i key={j} initial={{scaleY:0}} animate={{scaleY:1}} transition={{duration:.6,delay:.045*i,ease}} style={{height:n/100+'%'}}/>)}<small>{m.slice(0,3)}</small>
      </button>)}</div></div>
      <div><h4>Spending breakdown</h4>
        <div className="breakdown"><div className="ring"><svg viewBox="0 0 110 110" aria-hidden="true">
          {items.map(c=>{const start=offset;offset+=c.amount/spent*100
            return <circle key={c.label} r="44" cx="55" cy="55" fill="none" stroke={c.color} strokeWidth="16" pathLength="100" strokeDasharray={(offset-start-.7)+' 100'} strokeDashoffset={-start}/>
          })}</svg><b>{dollars(spent)}</b></div><Legend month={month}/></div>
      </div>
    </div>
  </div>
}

export function Demo({tab,setTab}:{tab:number,setTab:(n:number)=>void}){
  const Active=[Overview,Budget,Savings,Payoff][tab]
  return <div className="demo">
    <div className="demo-nav"><div className="demo-label"><i/>Sample workspace</div>
      <div className="tabs">{tabs.map((label,i)=>{
        const Icon=icons[i]
        return <button key={label} aria-pressed={i===tab} onClick={()=>setTab(i)}><Icon/>{label}</button>
      })}</div>
      <a href="/welcome/dashboard-demo/index.html">Full demo <ArrowUpRight/></a>
    </div>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div className={'pane pane-'+tab} key={tab} initial={{opacity:0,x:12}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-12}} transition={{duration:.24,ease}}>
        {tab!==0&&<div className="pane-art"><Art name={['','page-budget','page-goals','page-mortgage'][tab]}/><h3>{['','Set your spending limit.','Plan your down payment.','Test an extra payment.'][tab]}</h3></div>}
        <Active/>
      </motion.div>
    </AnimatePresence>
  </div>
}
