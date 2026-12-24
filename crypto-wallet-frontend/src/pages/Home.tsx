import { BookOpen, Hourglass, type LucideIcon, WalletMinimal } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CoinIcon } from '../components/Coin'
import { Change, LivePrice } from '../components/Figures'
import MarketTable from '../components/MarketTable'
import Raven from '../components/Raven'
import { type Coin, coins } from '../market/coins'
import { changeOf, type Ticker, useBreadth, useTickers } from '../market/useTickers'

const fills: [LucideIcon, string, string][] = [
  [
    BookOpen,
    'Market orders walk the book',
    'RAVEN takes a fresh copy of Binance’s order book and fills you level by level. A bigger order gets a worse average price, as it would on the exchange.',
  ],
  [
    Hourglass,
    'Limit orders wait',
    'They hold your money until the market reaches your price. Close the tab, and RAVEN goes through the candles you missed when you come back.',
  ],
  [
    WalletMinimal,
    'Your wallet stays with you',
    'There’s nothing to sign up for. Your balance and trades are saved in this browser, and each trade costs a 0.1% fee.',
  ],
]

export default function Home() {
  return (
    <>
      <title>RAVEN, paper trading on the live crypto market</title>
      <div className="relative overflow-hidden">
        <Clouds />
        <section className="relative mx-auto grid max-w-[1400px] items-center gap-x-16 gap-y-12 px-4 pt-6 pb-16 sm:px-8 lg:min-h-[calc(100svh-4.5rem)] lg:grid-cols-[1fr_minmax(30rem,44%)] lg:py-8">
          <div className="max-sm:text-center">
            {/* As big as the screen allows with the button still on it */}
            <Raven live className="-ml-3 w-[clamp(12rem,min(100svh-28rem,88vw),30rem)] max-sm:mx-auto" />
            <h1 className="mt-3 text-[clamp(2.5rem,4.6vw,4rem)]">
              Trade <strong>crypto</strong>
              <br />
              with play <strong className="text-mist">money</strong>
            </h1>
            <p className="mt-5 max-w-[44ch] text-lg text-mist max-sm:mx-auto">
              Live Binance prices, the real order book and 10,000 virtual dollars to start with.
            </p>
            <Link
              to="/trade"
              className="mt-7 inline-block rounded-control bg-go px-10 py-3.5 text-lg font-semibold transition-colors hover:bg-[#1447e6] active:translate-y-px"
            >
              Start trading
            </Link>
          </div>
          <CoinList />
        </section>

        <section className="relative mx-auto grid max-w-[1400px] items-center gap-x-16 gap-y-10 px-4 py-20 sm:px-8 lg:grid-cols-[1fr_1.25fr] lg:py-28">
          <div>
            <h2 className="text-4xl lg:text-5xl">
              Orders that fill <strong>like on the exchange</strong>
            </h2>
            <p className="mt-5 max-w-[46ch] text-lg text-mist">
              The money is virtual. The prices, the order book and the mistakes you can make are not.
            </p>
          </div>
          <ul className="grid gap-5">
            {fills.map(([Icon, title, text]) => (
              <li key={title} className="flex items-start gap-5 rounded-panel bg-raven/70 p-6">
                <span className="grid size-13 shrink-0 place-items-center rounded-full bg-badge">
                  <Icon className="size-6" aria-hidden />
                </span>
                <div>
                  <h3 className="text-xl font-semibold">{title}</h3>
                  <p className="mt-1.5 text-mist">{text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section id="markets" className="scroll-mt-18 bg-linear-to-br from-[#4a1173] via-[#1c398e] to-[#312c85] py-20 lg:py-28">
        <div className="mx-auto max-w-[1400px] px-3 sm:px-8">
          <Breadth />
          <div className="mt-10 rounded-panel bg-raven/45 p-3 sm:p-6">
            <MarketTable />
          </div>
        </div>
      </section>
    </>
  )
}

function Clouds() {
  return (
    <div aria-hidden="true">
      <div className="cloud -top-60 -left-48 size-[40rem] bg-[radial-gradient(closest-side,rgb(152_16_250/0.5),transparent)]" />
      <div className="cloud top-1/3 -right-64 size-[46rem] bg-[radial-gradient(closest-side,rgb(230_0_118/0.34),transparent)] [animation-delay:-5s]" />
      <div className="cloud -bottom-72 left-1/4 size-[52rem] bg-[radial-gradient(closest-side,rgb(0_201_80/0.2),transparent)] [animation-delay:-10s]" />
    </div>
  )
}

const lists = {
  popular: { label: 'Popular', value: (t: Ticker) => t.volume },
  rising: { label: 'Top gainers', value: changeOf },
}

/** Ten coins next to the raven, live. */
function CoinList() {
  const [list, setList] = useState<keyof typeof lists>('popular')
  const known = useTickers((t) => Object.keys(t).length)

  // Sorted when asked, not on every tick, so rows don't move from under the pointer.
  const rows = useMemo(() => {
    const tickers = useTickers.getState()
    const value = ({ id }: Coin) => (tickers[id] ? lists[list].value(tickers[id]) : -Infinity)
    return [...coins].sort((a, b) => value(b) - value(a)).slice(0, 10)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `known` re-sorts as the first prices arrive
  }, [list, known])

  return (
    <div className="panel p-4 shadow-2xl shadow-raven/40 sm:p-6">
      <div className="mb-3 flex items-center gap-4 whitespace-nowrap sm:gap-5">
        {(Object.keys(lists) as (keyof typeof lists)[]).map((key) => (
          <button
            key={key}
            aria-pressed={key === list}
            onClick={() => setList(key)}
            className="border-b-2 border-transparent pb-2 text-mist sm:text-lg hover:text-moon aria-pressed:border-star aria-pressed:text-moon"
          >
            {lists[key].label}
          </button>
        ))}
        <Link to="/#markets" className="ml-auto pb-2 text-sm text-mist hover:text-moon">
          View all {coins.length} coins
        </Link>
      </div>
      <ul>
        {rows.map((coin) => (
          <CoinRow key={coin.id} coin={coin} />
        ))}
      </ul>
    </div>
  )
}

function CoinRow({ coin }: { coin: Coin }) {
  const ticker = useTickers((t) => t[coin.id])
  return (
    <li className="border-t border-quill first:border-t-0">
      {/* Ten rows fit the height of the screen, next to the raven */}
      <Link to={`/trade/${coin.id}`} className="-mx-2 flex h-[clamp(2.875rem,(100svh-14.75rem)/10,3.75rem)] items-center gap-3 rounded-control px-2 hover:bg-wing">
        <CoinIcon coin={coin} className="size-8" />
        <span className="font-medium">
          {coin.id} {coin.name !== coin.id && coin.name}
        </span>
        {ticker && (
          <span className="ml-auto text-right tabular-nums">
            <span className="block font-medium">
              <LivePrice coin={coin} value={ticker.price} />
            </span>
            <span className="block text-sm">
              <Change ticker={ticker} />
            </span>
          </span>
        )}
      </Link>
    </li>
  )
}

function Breadth() {
  const breadth = useBreadth()
  return (
    <>
      <h2 className="w-fit bg-linear-to-r from-[#05df72] to-[#5cb3ff] bg-clip-text pb-1 text-4xl text-transparent lg:text-6xl">
        <strong>{breadth ? `${breadth.up} of ${breadth.known} coins are up today` : 'Waiting for the market'}</strong>
      </h2>
      <p className="mt-4 max-w-[60ch] text-lg text-mist">
        The raven keeps watch. Its left eye is a moon that fills as more of these coins rise, and its right eye glints
        with every new Bitcoin price.
      </p>
    </>
  )
}
