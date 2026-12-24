import { ChevronDown } from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import Chart from '../components/Chart'
import Choice from '../components/Choice'
import { CoinIcon } from '../components/Coin'
import { Change, LivePrice } from '../components/Figures'
import { Footer } from '../components/Layout'
import OrderBook from '../components/OrderBook'
import Orders from '../components/Orders'
import Ticket from '../components/Ticket'
import { compact, price } from '../lib/format'
import type { Interval } from '../market/api'
import { type Coin, coinById, coins } from '../market/coins'
import { useBook } from '../market/useBook'
import { useTickers } from '../market/useTickers'

export default function Trade() {
  const { coin: id = 'BTC' } = useParams()
  const coin = coinById.get(id)
  return coin ? <Desk key={id} coin={coin} /> : <Navigate to="/trade" replace />
}

function Desk({ coin }: { coin: Coin }) {
  const book = useBook(coin.id)
  const [limit, setLimit] = useState<string>()
  const [interval, setInterval] = useState<Interval>('1h')
  const ticker = useTickers((t) => t[coin.id])

  return (
    <>
      <title>{`${ticker ? `${price(coin, ticker.price)} ` : ''}${coin.id} on RAVEN`}</title>
      <h1 className="sr-only">Trade {coin.name}</h1>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2 px-2 lg:h-[calc(100svh-4.5rem)] lg:min-h-[52rem] lg:grid-cols-[minmax(0,1fr)_17rem_18.5rem] lg:grid-rows-[auto_minmax(0,1fr)_12rem] lg:pb-2">
        <header className="panel flex flex-wrap items-center gap-x-9 gap-y-3 px-4 py-3 lg:col-span-3">
          <CoinPicker coin={coin} />
          {ticker && (
            <>
              <p className="text-2xl font-semibold">
                <LivePrice coin={coin} value={ticker.price} />
              </p>
              <dl className="flex flex-wrap gap-x-9 gap-y-2">
                <Stat label="24 hours">
                  <Change ticker={ticker} />
                </Stat>
                <Stat label="High">{price(coin, ticker.high)}</Stat>
                <Stat label="Low">{price(coin, ticker.low)}</Stat>
                <Stat label="Volume, USDT">{compact(ticker.volume)}</Stat>
              </dl>
            </>
          )}
        </header>

        <section className="panel flex h-[26rem] flex-col gap-2 p-3 lg:h-auto" aria-label="Chart">
          <Choice
            legend="Candle length"
            options={{ '1m': '1m', '15m': '15m', '1h': '1h', '4h': '4h', '1d': '1d' }}
            value={interval}
            onChange={setInterval}
            className="self-start text-sm"
          />
          <div className="min-h-0 flex-1">
            <Chart coin={coin} interval={interval} />
          </div>
        </section>
        <section className="panel overflow-hidden max-lg:order-1 max-lg:h-[32rem]" aria-label="Order book">
          <OrderBook coin={coin} book={book} onPick={(p) => setLimit(p.toFixed(Math.round(-Math.log10(coin.tick))))} />
        </section>
        <section className="panel lg:row-span-2" aria-label="New order">
          <Ticket coin={coin} book={book} limit={limit} onLimit={setLimit} />
        </section>
        <div className="panel overflow-auto max-lg:order-2 lg:col-span-2">
          <Orders />
        </div>
      </div>
      <Footer />
    </>
  )
}

function CoinPicker({ coin }: { coin: Coin }) {
  const navigate = useNavigate()
  return (
    <label className="relative flex items-center gap-3 rounded-control has-focus-visible:outline-2 has-focus-visible:outline-star">
      <CoinIcon coin={coin} className="size-9" />
      <span className="wide text-xl">{coin.name}</span>
      <span className="text-mist">{coin.id}/USDT</span>
      <ChevronDown className="size-4 text-mist" aria-hidden />
      {/* The native list opens on top of the styled label */}
      <select
        aria-label="Coin"
        value={coin.id}
        onChange={(e) => navigate(`/trade/${e.target.value}`)}
        className="absolute inset-0 w-full appearance-none text-raven opacity-0"
      >
        {coins.map(({ id, name }) => (
          <option key={id} value={id}>
            {name} ({id})
          </option>
        ))}
      </select>
    </label>
  )
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-mist">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}
