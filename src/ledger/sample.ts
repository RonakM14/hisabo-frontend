// Keep the story in sync with the November example in welcome/dashboard-demo.
export const categories=[
  {label:'Housing',amount:1800,color:'#284b3a'},
  {label:'Food',amount:680,color:'#537762'},
  {label:'Shopping',amount:395,color:'#79957b'},
  {label:'Utilities',amount:280,color:'#bc9145'},
  {label:'Transport',amount:245,color:'#e1c589'}
]
export const totalSpent=categories.reduce((sum,item)=>sum+item.amount,0)
export function targetMonth(start:Date,monthly:number){
  return new Date(start.getFullYear(),start.getMonth()+Math.ceil(30000/monthly),1)
}
