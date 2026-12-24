import { amount, percent, price } from '../lib/format'
import type { Book, Level } from '../market/api'
import type { Coin } from '../market/coins'

const DEPTH = 10

export default function OrderBook({ coin, book, onPick }: { coin: Coin; book?: Book; onPick: (price: number) => void }) {
  if (!book) return <p className="p-4 text-mist">Loading the order book</p>
  const asks = book.asks.slice(0, DEPTH)
  const bids = book.bids.slice(0, DEPTH)
  const sum = (levels: Level[]) => levels.reduce((total, [, qty]) => total + qty, 0)
  const deepest = Math.max(sum(asks), sum(bids))
  const [ask, bid] = [asks[0]?.[0], bids[0]?.[0]]

  const row = (side: 'ask' | 'bid') => (level: Level, i: number, levels: Level[]) => {
    const total = sum(levels.slice(0, i + 1))
    const tone = `color-mix(in srgb, var(--color-${side === 'ask' ? 'fall' : 'rise'}) 17%, transparent)`
    const edge = `${100 - (total / deepest) * 100}%`
    return (
      <tr
        key={i}
        onClick={() => onPick(level[0])}
        className="cursor-pointer hover:bg-wing"
        style={{ backgroundImage: `linear-gradient(90deg, transparent ${edge}, ${tone} ${edge})` }}
      >
        <td className={`pl-4 text-left ${side === 'ask' ? 'text-fall' : 'text-rise'}`}>{price(coin, level[0])}</td>
        <td>{amount(coin, level[1])}</td>
        <td className="pr-4 text-mist">{amount(coin, total)}</td>
      </tr>
    )
  }

  return (
    <table className="h-full w-full table-fixed text-right text-[0.8125rem]/none">
      <caption className="sr-only">Order book. Choosing a price below fills the limit price.</caption>
      <thead className="text-mist">
        <tr className="h-9">
          <th className="pl-4 text-left">Price</th>
          <th>Amount</th>
          <th className="pr-4">Total</th>
        </tr>
      </thead>
      <tbody>{asks.map(row('ask')).reverse()}</tbody>
      <tbody>
        <tr className="h-10">
          <td colSpan={3} className="px-4 text-left text-mist">
            {ask && bid ? `Spread ${price(coin, ask - bid)} (${percent((ask - bid) / ask, 3).replace('+', '')})` : 'No orders'}
          </td>
        </tr>
      </tbody>
      <tbody>{bids.map(row('bid'))}</tbody>
    </table>
  )
}
