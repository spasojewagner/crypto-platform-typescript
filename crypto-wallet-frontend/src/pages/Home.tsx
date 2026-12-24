import { Link } from 'react-router-dom'
import { Footer } from '../components/Layout'
import MarketTable from '../components/MarketTable'
import Raven from '../components/Raven'
import { useBreadth } from '../market/useTickers'

const fills = [
  [
    'Market orders walk the book.',
    'RAVEN takes a fresh copy of Binance’s order book and fills you level by level. A bigger order gets a worse average price, as it would on the exchange.',
  ],
  [
    'Limit orders wait.',
    'They hold your money until the market reaches your price. If you close the tab, RAVEN goes through the candles you missed when you come back.',
  ],
  [
    'Your wallet stays with you.',
    'There’s nothing to sign up for. Your balance and trades are saved in this browser, and each trade costs a 0.1% fee.',
  ],
]

export default function Home() {
  return (
    <>
      <title>RAVEN, paper trading on the live crypto market</title>
      <section className="relative z-10 mx-auto flex max-w-[1400px] flex-col px-4 sm:px-8 lg:min-h-[min(46rem,calc(100svh-10rem))] lg:justify-center">
        <div className="relative pt-8 pb-12 lg:max-w-[47%] lg:pt-0 lg:pb-16">
          <h1 className="text-[clamp(3rem,13.5vw,4.5rem)] lg:text-[clamp(3.5rem,6.3vw,5.75rem)]">
            Real market. Play money.
          </h1>
          <p className="mt-6 max-w-[42ch] text-lg">
            RAVEN streams live Binance prices and fills your orders from the real order book. You start with 10,000
            virtual dollars.
          </p>
          <p className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              to="/trade"
              className="rounded-control bg-raven px-6 py-3.5 font-semibold text-moon transition-transform active:scale-[0.98]"
            >
              Start trading
            </Link>
            <Link to="/#markets" className="font-semibold underline underline-offset-4">
              See the markets
            </Link>
          </p>
        </div>
        {/* The black section below is the rest of the bird: it starts where the neck is widest. */}
        <div className="pointer-events-none relative -mx-4 h-[66vw] sm:mx-0 lg:absolute lg:right-0 lg:bottom-0 lg:h-0 lg:w-[min(54vw,50rem)]">
          <Raven live className="absolute top-0 w-full lg:top-auto lg:bottom-0 lg:translate-y-[33%]" />
        </div>
      </section>

      <div className="bg-raven text-moon">
        <div className="mx-auto max-w-[1400px] px-4 sm:px-8">
          <section id="markets" className="pt-[36vw] lg:pt-20">
            <Breadth />
            <div className="mt-14 lg:mt-24">
              <MarketTable />
            </div>
          </section>

          <section className="grid gap-10 py-24 lg:grid-cols-[1fr_1.4fr] lg:py-36">
            <h2 className="text-4xl lg:text-5xl">How your orders fill</h2>
            <dl className="grid gap-9">
              {fills.map(([title, text]) => (
                <div key={title}>
                  <dt className="text-lg font-semibold">{title}</dt>
                  <dd className="mt-1 max-w-[58ch] text-mist">{text}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
        <Footer className="border-t border-quill text-mist" />
      </div>
    </>
  )
}

function Breadth() {
  const breadth = useBreadth()
  return (
    <div className="lg:max-w-[44%]">
      <h2 className="text-4xl lg:text-5xl">
        {breadth ? `${breadth.up} of ${breadth.known} coins are up today` : 'Waiting for the market'}
      </h2>
      <p className="mt-5 max-w-[50ch] text-mist">
        The raven keeps watch. Its left eye is a moon that fills as more of these coins rise, and its right eye glints
        with every new Bitcoin price.
      </p>
    </div>
  )
}
