// The rules of the paper exchange. Everything here is a pure function of an account, so it can be tested.
import type { Book, Candle, Level } from '../market/api'
import type { Coin } from '../market/coins'

export const START = 10_000
export const FEE = 0.001
export const MIN_ORDER = 5

export type Side = 'buy' | 'sell'
export interface Order {
  id: string
  coin: string
  side: Side
  price: number
  qty: number
  time: number
}
export interface Fill extends Order {
  fee: number
  /** What a sale earned over the average cost, after fees */
  profit?: number
}
export interface Account {
  cash: number
  /** `cost` is what the coins on hand were bought for, fees included */
  holdings: Record<string, { qty: number; cost: number }>
  orders: Order[]
  fills: Fill[]
}
/** A buy says how much to spend, a sale how much to sell. Without a limit it is a market order. */
export interface Ticket {
  coin: Coin
  side: Side
  amount: number
  limit?: number
}

export const emptyAccount = (): Account => ({ cash: START, holdings: {}, orders: [], fills: [] })

const decimals = (step: number) => Math.max(0, Math.round(-Math.log10(step)))
/** Rounds down to a step without float dust: 0.3 / 0.1 is 2.9999999999999996 */
export const floorTo = (value: number, step: number) => +(Math.floor(value / step + 1e-6) * step).toFixed(decimals(step))
const cents = (value: number) => +value.toFixed(8)

/** Cash that open buy orders have not claimed yet. */
export const freeCash = (a: Account) =>
  cents(a.orders.reduce((left, o) => (o.side === 'buy' ? left - o.price * o.qty * (1 + FEE) : left), a.cash))

/** Coins that open sell orders have not claimed yet. */
export const freeCoins = (a: Account, coin: string) =>
  cents(
    a.orders.reduce(
      (left, o) => (o.side === 'sell' && o.coin === coin ? left - o.qty : left),
      a.holdings[coin]?.qty ?? 0,
    ),
  )

/** Takes `qty` from the book, best price first, stopping at the limit. */
export function walk(levels: Level[], qty: number, side: Side, limit?: number) {
  let left = qty
  let cost = 0
  for (const [price, available] of levels) {
    if (left <= 0 || (limit && (side === 'buy' ? price > limit : price < limit))) break
    const taken = Math.min(left, available)
    cost += taken * price
    left -= taken
  }
  return { qty: cents(qty - left), cost }
}

/** How many coins `money` buys from the asks, or undefined when they are not deep enough. */
function coinsFor(asks: Level[], money: number) {
  let left = money
  let qty = 0
  for (const [price, available] of asks) {
    if (price * available >= left) return qty + left / price
    qty += available
    left -= price * available
  }
}

export interface Quote {
  /** Coins the whole order asks for */
  qty: number
  /** Coins that trade right away, and what they cost or bring before the fee */
  now: { qty: number; cost: number }
  /** Average price of those coins against the best price in the book */
  slippage: number
}

export const TOO_THIN = 'The order book is too thin for that much. Try a smaller amount.'

/** What a ticket would do against this book. Throws a message for the trader when it can't be done. */
export function quote(a: Account, { coin, side, amount, limit }: Ticket, book: Book): Quote {
  if (!(amount > 0)) throw new Error('Enter an amount.')
  if (limit !== undefined && !(limit > 0)) throw new Error('Enter a price.')
  if (side === 'buy' && amount > freeCash(a) + 1e-6) throw new Error('You don’t have that much USDT available.')
  if (side === 'sell' && amount > freeCoins(a, coin.id) + coin.step / 2) {
    throw new Error(`You don’t have that much ${coin.id} available.`)
  }

  const levels = side === 'buy' ? book.asks : book.bids
  const money = amount / (1 + FEE)
  const wanted = side === 'sell' ? amount : limit ? money / limit : coinsFor(levels, money)
  if (wanted === undefined) throw new Error(TOO_THIN)
  const qty = floorTo(wanted, coin.step)
  const now = walk(levels, qty, side, limit)
  if (!limit && now.qty < qty) throw new Error(TOO_THIN)
  const size = side === 'buy' ? amount : now.cost + (qty - now.qty) * (limit ?? 0)
  if (!qty || size < MIN_ORDER) throw new Error(`The smallest order is ${MIN_ORDER} USDT.`)

  const best = levels[0]?.[0]
  return { qty, now, slippage: now.qty && best ? Math.abs(now.cost / now.qty / best - 1) : 0 }
}

/** Runs a ticket: what the book can fill trades now, the rest of a limit order waits. */
export function place(a: Account, ticket: Ticket, book: Book, time: number): Account {
  const { qty, now } = quote(a, ticket, book)
  const base = { coin: ticket.coin.id, side: ticket.side, time }
  const filled = now.qty
    ? settle(a, { ...base, id: crypto.randomUUID(), price: now.cost / now.qty, qty: now.qty })
    : a
  const rest = floorTo(qty - now.qty, ticket.coin.step)
  if (!ticket.limit || !rest) return filled
  return { ...filled, orders: [{ ...base, id: crypto.randomUUID(), price: ticket.limit, qty: rest }, ...filled.orders] }
}

/** Moves money and coins for one trade and writes it down. */
function settle(a: Account, trade: Order): Account {
  const { coin, side, price, qty } = trade
  const value = price * qty
  const fee = cents(value * FEE)
  const held = a.holdings[coin] ?? { qty: 0, cost: 0 }
  const sold = side === 'sell' ? held.cost * Math.min(1, qty / held.qty) : 0
  const left = cents(side === 'buy' ? held.qty + qty : held.qty - qty)

  const holdings = { ...a.holdings, [coin]: { qty: left, cost: side === 'buy' ? held.cost + value + fee : held.cost - sold } }
  if (left <= 0) delete holdings[coin]
  return {
    ...a,
    cash: cents(side === 'buy' ? a.cash - value - fee : a.cash + value - fee),
    holdings,
    fills: [{ ...trade, fee, ...(side === 'sell' && { profit: cents(value - fee - sold) }) }, ...a.fills],
  }
}

/** Fills a waiting order at its own price. */
export function fillOrder(a: Account, id: string, time: number): Account {
  const order = a.orders.find((o) => o.id === id)
  if (!order) return a
  return settle({ ...a, orders: a.orders.filter((o) => o.id !== id) }, { ...order, time })
}

export const reached = (o: Order, low: number, high: number) => (o.side === 'buy' ? low <= o.price : high >= o.price)

/** When an order would have filled while nobody was watching, in milliseconds. */
export function missedFill(order: Order, candles: Candle[], seconds: number): number | undefined {
  const candle = candles.find((c) => c.time * 1000 >= order.time && reached(order, c.low, c.high))
  return candle && (candle.time + seconds) * 1000
}

/** Cash plus coins at the given prices. Coins without a price yet count at cost. */
export const worth = (a: Account, priceOf: (coin: string) => number | undefined) =>
  Object.entries(a.holdings).reduce((sum, [coin, { qty, cost }]) => {
    const price = priceOf(coin)
    return sum + (price === undefined ? cost : price * qty)
  }, a.cash)
