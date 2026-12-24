import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { CoinName } from '../components/Coin'
import { Footer } from '../components/Layout'
import Orders from '../components/Orders'
import { amount, percent, price, signedUsd, toneOf, usd } from '../lib/format'
import { coinById } from '../market/coins'
import { useTickers } from '../market/useTickers'
import { freeCash, START, worth } from '../paper/engine'
import { usePaper } from '../paper/usePaper'

// Shades from the raven's feathers, light enough to read on black.
const shades = ['#8f78d6', '#6f82d8', '#55a0c4', '#4fb89f', '#86c98b']

export default function Wallet() {
  const paper = usePaper()
  const tickers = useTickers()
  const priceOf = (coin: string) => tickers[coin]?.price
  const total = worth(paper, priceOf)
  const gain = total - START
  const claimed = paper.cash - freeCash(paper)
  const rows = Object.entries(paper.holdings)
    .map(([id, { qty, cost }]) => {
      const value = (priceOf(id) ?? cost / qty) * qty
      return { coin: coinById.get(id)!, qty, cost, value }
    })
    .sort((a, b) => b.value - a.value)
    .map((row, i) => ({ ...row, shade: shades[i % shades.length] }))

  return (
    <>
      <title>Wallet on RAVEN</title>
      <div className="mx-auto grid max-w-[1400px] grid-cols-[minmax(0,1fr)] gap-2 px-2 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6 px-2 pt-10 pb-10 sm:px-0">
          <div>
            <h1 className="text-[clamp(2.75rem,9vw,5.5rem)]">{usd(total)}</h1>
            <p className="mt-4 text-lg">
              {gain ? `${signedUsd(gain)} (${percent(gain / START)}) since you started with ${usd(START)}` : 'All of it virtual, none of it spent.'}
            </p>
          </div>
          <StartOver />
        </div>

        <section className="panel p-4 sm:p-6" aria-label="What you hold">
          {rows.length > 0 && (
            <div className="mb-5 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
              {rows.map((r) => (
                <i key={r.coin.id} style={{ flexGrow: r.value, background: r.shade }} />
              ))}
              <i style={{ flexGrow: paper.cash }} className="bg-quill" />
            </div>
          )}
          <table className="w-full text-right">
            <thead className="text-sm text-mist">
              <tr>
                <th className="pb-2 text-left">Coin</th>
                <th className="hidden pb-2 sm:table-cell">Amount</th>
                <th className="hidden pb-2 md:table-cell">Average cost</th>
                <th className="hidden pb-2 md:table-cell">Price</th>
                <th className="pb-2">Value</th>
                <th className="pb-2 pl-5">Profit</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ coin, qty, cost, value, shade }) => (
                <tr key={coin.id} className="relative h-14 border-t border-quill hover:bg-wing">
                  <td className="text-left">
                    <Link to={`/trade/${coin.id}`} className="flex items-center gap-3 after:absolute after:inset-0">
                      <i className="h-7 w-1 rounded-full" style={{ background: shade }} />
                      <CoinName coin={coin} />
                    </Link>
                  </td>
                  <td className="hidden sm:table-cell">{amount(coin, qty)}</td>
                  <td className="hidden md:table-cell">{price(coin, cost / qty)}</td>
                  <td className="hidden md:table-cell">{price(coin, value / qty)}</td>
                  <td>{usd(value)}</td>
                  <td className={`pl-5 ${toneOf(value - cost)}`}>
                    {signedUsd(value - cost)} <span className="hidden sm:inline">({percent(value / cost - 1)})</span>
                  </td>
                </tr>
              ))}
              <tr className="h-14 border-t border-quill">
                <td className="text-left font-semibold">
                  USDT {claimed > 0 && <span className="font-normal text-mist">{usd(claimed)} held by waiting orders</span>}
                </td>
                <td className="hidden sm:table-cell" />
                <td className="hidden md:table-cell" />
                <td className="hidden md:table-cell" />
                <td>{usd(paper.cash)}</td>
                <td />
              </tr>
            </tbody>
          </table>
          {!rows.length && (
            <p className="mt-4 text-mist">
              No coins yet.{' '}
              <Link to="/trade" className="font-semibold text-star underline underline-offset-4">
                Buy your first
              </Link>
            </p>
          )}
        </section>
        <div className="panel overflow-x-auto sm:p-2">
          <Orders />
        </div>
      </div>
      <Footer />
    </>
  )
}

function StartOver() {
  const dialog = useRef<HTMLDialogElement>(null)
  const startOver = usePaper((p) => p.startOver)
  return (
    <>
      <button onClick={() => dialog.current?.showModal()} className="font-semibold underline underline-offset-4">
        Start over
      </button>
      <dialog ref={dialog} aria-labelledby="start-over" className="panel m-auto max-w-sm p-6 backdrop:bg-raven/60">
        <h2 id="start-over" className="text-2xl">
          Start over?
        </h2>
        <p className="mt-3 text-mist">
          Your coins, orders and trades are erased, and you’re back to {usd(START)}. This can’t be undone.
        </p>
        <form method="dialog" className="mt-6 flex gap-3">
          <button onClick={startOver} className="rounded-control bg-fall px-4 py-2.5 font-semibold text-raven">
            Erase and restart
          </button>
          <button className="rounded-control bg-wing px-4 py-2.5 font-semibold hover:bg-quill">Keep trading</button>
        </form>
      </dialog>
    </>
  )
}
