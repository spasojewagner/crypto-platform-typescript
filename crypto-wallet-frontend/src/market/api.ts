const BASE = 'https://data-api.binance.vision/api/v3'

export type Level = [price: number, qty: number]
export interface Book {
  bids: Level[]
  asks: Level[]
}
export interface Candle {
  /** Opening time in seconds */
  time: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}
export type RawBook = Record<'bids' | 'asks', [string, string][]>

export const intervals = { '1m': 60, '15m': 900, '1h': 3600, '4h': 14400, '1d': 86400 }
export type Interval = keyof typeof intervals

async function get<T>(path: string, params: Record<string, string | number>): Promise<T> {
  const query = new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))
  const response = await fetch(`${BASE}${path}?${query}`)
  if (!response.ok) throw new Error(`Binance answered with ${response.status}`)
  return response.json()
}

export async function fetchCandles(coin: string, interval: Interval, limit = 500, startTime?: number): Promise<Candle[]> {
  const rows = await get<[number, ...string[]][]>('/klines', {
    symbol: `${coin}USDT`,
    interval,
    limit,
    ...(startTime && { startTime }),
  })
  return rows.map(([time, open, high, low, close, volume]) => ({
    time: time / 1000,
    open: +open,
    high: +high,
    low: +low,
    close: +close,
    volume: +volume,
  }))
}

/** Open, last, high, low and volume of the last 24 hours. One unknown coin fails the whole request. */
export const fetchDay = (coins: string[]) =>
  get<Record<'symbol' | 'openPrice' | 'lastPrice' | 'highPrice' | 'lowPrice' | 'quoteVolume', string>[]>('/ticker/24hr', {
    symbols: JSON.stringify(coins.map((coin) => `${coin}USDT`)),
    type: 'MINI',
  })

export const fetchBook = async (coin: string, limit: number) =>
  parseBook(await get<RawBook>('/depth', { symbol: `${coin}USDT`, limit }))

export const parseBook = ({ bids, asks }: RawBook): Book => ({
  bids: bids.map(([price, qty]) => [+price, +qty]),
  asks: asks.map(([price, qty]) => [+price, +qty]),
})
