import {expect,it} from 'vitest'
import {totalSpent,targetMonth} from './sample'

it('matches the November dashboard',()=>expect(totalSpent).toBe(3400))
it('rounds up partial months without skipping short months',()=>{
  const start=new Date(2026,11,31)
  expect(targetMonth(start,1250)).toEqual(new Date(2028,11,1))
  expect(targetMonth(start,2750)).toEqual(new Date(2027,10,1))
  expect(targetMonth(start,3250)).toEqual(new Date(2027,9,1))
  expect(targetMonth(start,250)).toEqual(new Date(2036,11,1))
})
