import { useQuery } from '@tanstack/react-query'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { compact } from '../lib/format'
import { fetchCandles } from '../market/api'
import { type Coin, coins } from '../market/coins'
import { changeOf, type Ticker, useTickers } from '../market/useTickers'
import { CoinName } from './Coin'
import { Change, LivePrice } from './Figures'

const columns = {
  price: { label: 'Price', value: (t: Ticker) => t.price, className: '' },
  change: { label: '24 hours', value: changeOf, className: '' },
  volume: { label: 'Volume', value: (t: Ticker) => t.volume, className: 'hidden md:table-cell' },
}
type Column = keyof typeof columns

export default function MarketTable() {
  const [sort, setSort] = useState<{ by: Column; rising: boolean }>({ by: 'volume', rising: false })
  const known = useTickers((t) => Object.keys(t).length)

  // Sorted when asked, not on every tick, so rows don't move from under the pointer.
  const rows = useMemo(() => {
    const tickers = useTickers.getState()
    const value = ({ id }: Coin) => (tickers[id] ? columns[sort.by].value(tickers[id]) : -Infinity)
    return [...coins].sort((a, b) => (sort.rising ? value(a) - value(b) : value(b) - value(a)))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `known` re-sorts as the first prices arrive
  }, [sort, known])

  return (
    <table className="w-full table-fixed text-right">
      <thead className="text-sm text-mist">
        <tr>
          <th className="w-[44%] pb-3 text-left md:w-[30%]">Coin</th>
          {(Object.keys(columns) as Column[]).map((by) => {
            const active = sort.by === by
            const Arrow = sort.rising ? ArrowUp : ArrowDown
            return (
              <th
                key={by}
                aria-sort={active ? (sort.rising ? 'ascending' : 'descending') : 'none'}
                className={`pb-3 ${columns[by].className}`}
              >
                <button
                  onClick={() => setSort({ by, rising: active && !sort.rising })}
                  className={`inline-flex items-center gap-1 hover:text-moon ${active ? 'text-moon' : ''}`}
                >
                  {active && <Arrow className="size-3.5" aria-hidden />}
                  {columns[by].label}
                </button>
              </th>
            )
          })}
          <th className="hidden pb-3 lg:table-cell">Low to high today</th>
          <th className="hidden pb-3 md:table-cell">Last 24 hours</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((coin) => (
          <Row key={coin.id} coin={coin} />
        ))}
      </tbody>
    </table>
  )
}

function Row({ coin }: { coin: Coin }) {
  const ticker = useTickers((t) => t[coin.id])
  return (
    <tr className="relative h-14 border-t border-quill hover:bg-wing">
      <td className="text-left">
        <Link to={`/trade/${coin.id}`} className="after:absolute after:inset-0">
          <CoinName coin={coin} />
        </Link>
      </td>
      {ticker ? (
        <>
          <td>
            <LivePrice coin={coin} value={ticker.price} />
          </td>
          <td>
            <Change ticker={ticker} />
          </td>
          <td className="hidden md:table-cell">{compact(ticker.volume)}</td>
          <td className="hidden lg:table-cell">
            <DayRange {...ticker} />
          </td>
          <td className="hidden md:table-cell">
            <Sparkline coin={coin} ticker={ticker} />
          </td>
        </>
      ) : (
        <td colSpan={5} className="text-mist">
          Waiting for a price
        </td>
      )}
    </tr>
  )
}

function DayRange({ low, high, price }: Ticker) {
  const at = high > low ? (price - low) / (high - low) : 0.5
  return (
    <span className="relative inline-block h-px w-28 bg-mist/50">
      <i className="absolute -top-1.5 h-3 w-0.5 bg-moon" style={{ left: `${Math.min(1, Math.max(0, at)) * 100}%` }} />
    </span>
  )
}

function Sparkline({ coin, ticker }: { coin: Coin; ticker: Ticker }) {
  const { data } = useQuery({
    queryKey: ['day', coin.id],
    queryFn: () => fetchCandles(coin.id, '1h', 24),
    staleTime: 600_000,
  })
  if (!data) return null
  const closes = [...data.map((c) => c.close), ticker.price]
  const low = Math.min(...closes)
  const span = Math.max(...closes) - low || 1
  const points = closes.map((c, i) => `${(i / (closes.length - 1)) * 120},${30 - ((c - low) / span) * 28}`)
  return (
    <svg viewBox="0 0 120 32" className="ml-auto h-8 w-30" aria-hidden="true">
      <polyline
        points={points.join(' ')}
        fill="none"
        strokeWidth="1.5"
        strokeLinejoin="round"
        className={changeOf(ticker) >= 0 ? 'stroke-rise' : 'stroke-fall'}
      />
    </svg>
  )
}
