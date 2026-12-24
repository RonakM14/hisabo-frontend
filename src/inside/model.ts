import { categories, totalSpent } from '../ledger/sample'

export const dollars = new Intl.NumberFormat('en-US', {
  currency: 'USD', style: 'currency', maximumFractionDigits: 0
}).format

export const months = ['June', 'July', 'August', 'September', 'October', 'November']
export const colors = ['#168366','#86c4a7','#f5ba79','#f18f72','#7f9fb7']
export function snapshot(month: number) {
  const income = 8200 - (5-month)*60
  const items = categories.map((item,i)=>({
    ...item, color:colors[i], amount:Math.round(item.amount * (1-(5-month)*.018))
  }))
  const spent = items.reduce((sum,c)=>sum+c.amount,0)
  return {income, spent, left:income-spent, items}
}

export const monthlyRoom = 8200-totalSpent
export const gap = 30000-18000
export function savingsMonths(monthly: number) {
  return Math.ceil(gap/monthly)
}

// Isolated, fixed-rate illustration. Real loans use the backend schedules.
export const principal = 320000
const rate = .06/12
export const payment = principal*rate/(1-(1+rate)**-360)
export function schedule(extra: number) {
  const balances = [principal]
  let balance = principal, interest = 0
  while(balance > .001 && balances.length<=360) {
    interest += balance*rate
    balance = Math.max(0,balance*(1+rate)-payment-extra)
    balances.push(balance)
  }
  return { balances, interest, months:balances.length-1 }
}
export const regular = schedule(0)
export function duration(months:number) {
  return [months>=12 && Math.floor(months/12)+' yr',months%12>0 && months%12+' mo'].filter(Boolean).join(' ') || '0 mo'
}

export const cashEvents = [
  {day:1,title:'Payday',amount:4100},
  {day:3,title:'Housing',amount:-1800},
  {day:9,title:'Food',amount:-680},
  {day:15,title:'Payday',amount:4100},
  {day:21,title:'Shopping',amount:-395},
  {day:25,title:'Utilities',amount:-280},
  {day:28,title:'Transport',amount:-245}
]
export function balanceOn(index:number) {
  return cashEvents.slice(0,index+1).reduce((sum,event)=>sum+event.amount,0)
}
