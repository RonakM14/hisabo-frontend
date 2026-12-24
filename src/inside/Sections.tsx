import { useState } from "react"
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, CalendarDays, Check, Minus, Plus } from 'lucide-react'
import { Art, Enter, ease } from './Demos'
import { dollars, cashEvents, balanceOn } from './model'

export function Paydays(){
  const [index,set]=useState(2)
  return <section className="paydays wide-section">
    <div className="wrap">
      <Enter><div className="eyebrow"><CalendarDays/> Paycheck forecast</div>
        <h2>Will the bills clear before payday?</h2>
        <p>Pick a date to see how much is in checking between deposits. This sample month starts at $0.</p>
      </Enter>
      <div className="timeline">
        <div className="timeline-summary">
          <div><small>Balance on November {cashEvents[index].day}</small>
            <motion.strong key={index} initial={{opacity:0,y:8}} animate={{opacity:1,y:0}} aria-live="polite">{dollars(balanceOn(index))}</motion.strong>
          </div>
          <Art name="paycheck-forecast"/>
        </div>
        <div className="days">{cashEvents.map((entry,i)=><button key={entry.day} onClick={()=>set(i)} aria-pressed={i===index}>
          <span>Nov {entry.day}</span><i>{i===index?<Check/>:entry.amount>0?<Plus/>:<Minus/>}</i>
          <span>{entry.title}</span><b>{entry.amount>0?'+':''}{dollars(entry.amount)}</b>
        </button>)}</div>
        <a className="text-link" href="/budget/paychecks">Open paycheck planner <ArrowRight/></a>
      </div>
    </div>
  </section>
}

const tools=[
  ['Net worth','What do you own and owe?','See account balances and investments alongside debts and your remaining mortgage.','page-netWorth','/accounts/net-worth'],
  ['Debt payoff','Which debt comes first?','Compare paying the smallest balance first with starting at the highest interest rate.','page-debt','/plan/debt'],
  ['Investments','How is your portfolio doing?','Review your holdings, what you paid, and how their value has changed.','page-investments','/accounts/investments'],
  ['Cash flow','Where did the money move?','Compare incoming and outgoing money across months to spot changes in your spending.','page-cashFlow','/reports/cash-flow']
]
export function Toolkit(){
  const [choice,select]=useState(0)
  const [title,heading,copy,art,href]=tools[choice]
  return <section className="toolkit wrap"><div className="eyebrow">More inside Hisabo</div>
    <h2>Beyond the monthly budget.</h2>
    <div className="tool-choice">{tools.map(([name],i)=><button key={name} aria-pressed={choice===i} onClick={()=>select(i)}>{name}</button>)}</div>
    <AnimatePresence mode="wait" initial={false}>
      <motion.div className="tool-page" key={choice} initial={{opacity:0,y:14}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-10}} transition={{duration:.3,ease}}>
        <Art name={art}/>
        <div><h3>{heading}</h3><p>{copy}</p><a className="text-link" href={href}>Open {title.toLowerCase()} <ArrowRight/></a></div>
      </motion.div>
    </AnimatePresence>
  </section>
}
