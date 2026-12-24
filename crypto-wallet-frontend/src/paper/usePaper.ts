import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { fetchBook, fetchCandles, intervals } from '../market/api'
import { useTickers } from '../market/useTickers'
import { type Account, emptyAccount, fillOrder, missedFill, place, reached, type Ticket } from './engine'

interface Paper extends Account {
  trade: (ticket: Ticket) => Promise<void>
  cancel: (orderId: string) => void
  startOver: () => void
}

const KEY = 'raven-paper'

/** The paper wallet. It lives in this browser and nowhere else. */
export const usePaper = create<Paper>()(
  persist(
    (set, get) => ({
      ...emptyAccount(),
      trade: async (ticket) => {
        // A fresh and deeper copy than the one on screen, so the fill is what the market really offers.
        const book = await fetchBook(ticket.coin.id, 100)
        set(place(get(), ticket, book, Date.now()))
      },
      cancel: (orderId) => set((a) => ({ orders: a.orders.filter((o) => o.id !== orderId) })),
      startOver: () => set(emptyAccount()),
    }),
    { name: KEY },
  ),
)

// Another tab traded: read the wallet again instead of overwriting it with an older copy.
window.addEventListener('storage', (event) => {
  if (event.key === KEY) void usePaper.persist.rehydrate()
})

/** Fills waiting orders as the market reaches their price. */
export function watchOrders(): () => void {
  usePaper.getState().orders.forEach(async (order) => {
    const age = Date.now() - order.time
    const interval = age < 16 * 3_600_000 ? '1m' : age < 40 * 86_400_000 ? '1h' : '1d'
    const candles = await fetchCandles(order.coin, interval, 1000, order.time).catch(() => [])
    const time = missedFill(order, candles, intervals[interval])
    if (time) usePaper.setState((a) => fillOrder(a, order.id, Math.min(time, Date.now())))
  })

  return useTickers.subscribe((tickers) => {
    for (const order of usePaper.getState().orders) {
      const price = tickers[order.coin]?.price
      if (price && reached(order, price, price)) usePaper.setState((a) => fillOrder(a, order.id, Date.now()))
    }
  })
}
