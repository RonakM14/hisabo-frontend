export const designs = [
  {name:'Workspace', color:'#effaf5', copy:'Explore the monthly dashboard.'},
  {name:'Journey', color:'#fcf6e9', copy:'Follow a paycheck toward a home.'},
  {name:'Flow', color:'#e3f6ee', copy:'See a month of spending in 3D.'},
  {name:'Build', color:'#fff4de', copy:'Watch a down payment take shape.'}
] as const

export function designUrl(index: number) {
  const choice = designs[(index + designs.length) % designs.length]
  return '/inside?view=' + choice.name.toLowerCase()
}
