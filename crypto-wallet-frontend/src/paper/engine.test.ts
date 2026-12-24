import { describe, expect, it } from 'vitest'
import type { Book } from '../market/api'
import { coinById } from '../market/coins'
import { emptyAccount, fillOrder, floorTo, freeCash, freeCoins, missedFill, place, quote, START, walk, worth } from './engine'

const coin = coinById.get('ETH')!
const book: Book = {
  asks: [[1000, 1], [1010, 2], [1100, 5]],
  bids: [[999, 1], [990, 2], [900, 5]],
}
const flat: Book = { asks: [[1000, 100]], bids: [[1000, 100]] }

describe('market orders', () => {
  it('average the levels they eat through', () => {
    expect(walk(book.asks, 2, 'buy')).toEqual({ qty: 2, cost: 2010 })
    const a = place(emptyAccount(), { coin, side: 'buy', amount: 2010 * 1.001 }, book, 1)
    expect(a.holdings.ETH.qty).toBeCloseTo(2, 3)
    expect(a.fills[0].price).toBeCloseTo(1005, 1)
    expect(quote(emptyAccount(), { coin, side: 'buy', amount: 2010 * 1.001 }, book).slippage).toBeCloseTo(0.005, 4)
  })

  it('cost exactly two fees when bought and sold at one price', () => {
    let a = place(emptyAccount(), { coin, side: 'buy', amount: 1001 }, flat, 1)
    expect(a.holdings.ETH.qty).toBe(1)
    a = place(a, { coin, side: 'sell', amount: 1 }, flat, 2)
    expect(a.cash).toBeCloseTo(START - 2, 8)
    expect(a.holdings).toEqual({})
    expect(a.fills[0].profit).toBeCloseTo(-2, 8)
  })

  it('can spend the whole balance but not a cent more', () => {
    const a = place(emptyAccount(), { coin, side: 'buy', amount: START }, flat, 1)
    expect(a.cash).toBeGreaterThanOrEqual(0)
    expect(a.cash).toBeLessThan(1)
    expect(() => place(emptyAccount(), { coin, side: 'buy', amount: START + 0.01 }, flat, 1)).toThrow(/USDT available/)
  })

  it('refuse what the book, the wallet or the exchange would refuse', () => {
    expect(() => place(emptyAccount(), { coin, side: 'buy', amount: 9999 }, book, 1)).toThrow(/too thin/)
    expect(() => place(emptyAccount(), { coin, side: 'sell', amount: 1 }, book, 1)).toThrow(/ETH available/)
    expect(() => place(emptyAccount(), { coin, side: 'buy', amount: 4.99 }, book, 1)).toThrow(/smallest order/)
    expect(place(emptyAccount(), { coin, side: 'buy', amount: 5 }, book, 1).fills).toHaveLength(1)
    expect(() => place(emptyAccount(), { coin, side: 'buy', amount: NaN }, book, 1)).toThrow(/Enter an amount/)
  })
})

describe('limit orders', () => {
  const resting = place(emptyAccount(), { coin, side: 'buy', amount: 1801.8, limit: 900 }, book, 60_000)

  it('wait and hold their money', () => {
    expect(resting.orders).toMatchObject([{ side: 'buy', price: 900, qty: 2 }])
    expect(resting.cash).toBe(START)
    expect(freeCash(resting)).toBeCloseTo(START - 1801.8, 8)
  })

  it('fill at their own price, once', () => {
    const a = fillOrder(resting, resting.orders[0].id, 2)
    expect(a.orders).toEqual([])
    expect(a.cash).toBeCloseTo(START - 1801.8, 8)
    expect(fillOrder(a, resting.orders[0].id, 3)).toBe(a)
  })

  it('take what is already cheap enough and wait for the rest', () => {
    const a = place(emptyAccount(), { coin, side: 'buy', amount: 5055.05, limit: 1010 }, book, 1)
    expect(a.fills[0]).toMatchObject({ qty: 3 })
    expect(a.orders[0]).toMatchObject({ price: 1010, qty: 2 })
  })

  it('stop the same coins from being sold twice', () => {
    let a = place(emptyAccount(), { coin, side: 'buy', amount: 1001 }, flat, 1)
    a = place(a, { coin, side: 'sell', amount: 0.6, limit: 2000 }, flat, 2)
    expect(freeCoins(a, 'ETH')).toBeCloseTo(0.4, 8)
    expect(() => place(a, { coin, side: 'sell', amount: 0.5 }, flat, 3)).toThrow(/ETH available/)
  })

  it('catch up on prices reached while the tab was closed', () => {
    const order = resting.orders[0]
    const candle = (minute: number, low: number) => ({ time: minute * 60, open: 1000, high: 1000, low, close: 1000, volume: 1 })
    expect(missedFill(order, [candle(0, 1), candle(1, 950), candle(2, 899)], 60)).toBe(180_000)
    expect(missedFill(order, [candle(0, 1), candle(1, 950)], 60)).toBeUndefined()
  })
})

it('rounds down to a step without float dust', () => {
  expect(floorTo(0.3, 0.1)).toBe(0.3)
  expect(floorTo(1.23456789, 0.0001)).toBe(1.2345)
  expect(floorTo(7.9, 1)).toBe(7)
})

it('values coins at the market and falls back to cost', () => {
  const a = place(emptyAccount(), { coin, side: 'buy', amount: 1001 }, flat, 1)
  expect(worth(a, () => 1100)).toBeCloseTo(START - 1001 + 1100, 8)
  expect(worth(a, () => undefined)).toBeCloseTo(START, 8)
})
