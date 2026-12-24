import { create } from 'zustand'
import { fetchDay } from './api'
import { coins } from './coins'
import { subscribe } from './stream'

export interface Ticker {
  price: number
  open: number
  high: number
  low: number
  /** Traded in the last 24 hours, in USDT */
  volume: number
}

/** The last 24 hours of every coin, keyed by coin id. A coin is missing until Binance sends its first price. */
export const useTickers = create<Partial<Record<string, Ticker>>>(() => ({}))

export const changeOf = (t: Ticker) => t.price / t.open - 1

/** Share of coins that are up today, or undefined until most prices have arrived. */
export function useBreadth() {
  const up = useTickers((t) => coins.filter(({ id }) => t[id] && changeOf(t[id]) > 0).length)
  const known = useTickers((t) => coins.filter(({ id }) => t[id]).length)
  return known < coins.length * 0.8 ? undefined : { up, known, share: up / known }
}

export function startTickers(): () => void {
  // The stream only speaks when a price changes, and a quiet coin can take a minute. If this fails, the stream
  // still fills every row in time.
  fetchDay(coins.map((c) => c.id))
    .then((rows) => {
      const first = rows.map((r) => [
        r.symbol.replace(/USDT$/, ''),
        { price: +r.lastPrice, open: +r.openPrice, high: +r.highPrice, low: +r.lowPrice, volume: +r.quoteVolume },
      ])
      useTickers.setState((current) => ({ ...Object.fromEntries(first), ...current }))
    })
    .catch(() => {})

  let fresh: Record<string, Ticker> = {}
  const stops = coins.map(({ id }) =>
    subscribe<Record<'c' | 'o' | 'h' | 'l' | 'q', string>>(`${id.toLowerCase()}usdt@miniTicker`, (t) => {
      fresh[id] = { price: +t.c, open: +t.o, high: +t.h, low: +t.l, volume: +t.q }
    }),
  )
  // 25 streams a second would mean 25 renders, so they land together.
  const timer = setInterval(() => {
    if (!Object.keys(fresh).length) return
    useTickers.setState(fresh)
    fresh = {}
  }, 500)

  return () => {
    clearInterval(timer)
    stops.forEach((stop) => stop())
  }
}
