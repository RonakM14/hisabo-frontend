import {expect,it} from 'vitest'
import {cashEvents,balanceOn,monthlyRoom,regular,schedule,payment,savingsMonths,snapshot} from './model'

it('reconciles spending across the tour',()=>{
  expect(snapshot(5)).toMatchObject({income:8200,spent:3400,left:4800})
  expect(savingsMonths(1000)).toBe(12)
  expect(savingsMonths(1100)).toBe(11)
})
it('compares extra principal to the same 30-year loan',()=>{
  expect(payment).toBeCloseTo(1918.56,2)
  expect(regular.months).toBe(360)
  for(const amount of [50,300,1000]){
    const result=schedule(amount)
    expect(result.months).toBeLessThan(regular.months)
    expect(result.interest).toBeLessThan(regular.interest)
    expect(result.balances.at(-1)).toBeCloseTo(0)
  }
})

it('keeps daily balances and unspent income aligned with the monthly demo',()=>{
  expect(balanceOn(2)).toBe(1620)
  expect(balanceOn(cashEvents.length-1)).toBe(snapshot(5).left)
  expect(monthlyRoom).toBe(4800)
})
