import { X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { amount, price, signedUsd, toneOf, usd, when } from '../lib/format'
import { coinById } from '../market/coins'
import type { Order } from '../paper/engine'
import { usePaper } from '../paper/usePaper'

const cell = 'py-1.5 pr-2.5 last:pr-0 sm:pr-4'

/** Waiting orders next to finished trades, for every coin. */
export default function Orders() {
  const { orders, fills, cancel } = usePaper()
  return (
    <div className="grid h-full gap-x-10 gap-y-8 p-4 text-[0.8125rem] sm:text-sm lg:grid-cols-2">
      <section>
        <h2 className="mb-2 font-sans text-base font-semibold tracking-normal [font-stretch:100%]">Waiting orders</h2>
        {orders.length ? (
          <table className="w-full text-right">
            <Head columns={['Limit', 'Amount', 'Value', '']} />
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-t border-quill">
                  <What {...o} />
                  <td className={cell}>{price(coinById.get(o.coin)!, o.price)}</td>
                  <td className={cell}>{amount(coinById.get(o.coin)!, o.qty)}</td>
                  <td className={cell}>{usd(o.price * o.qty)}</td>
                  <td className={cell}>
                    <button
                      onClick={() => cancel(o.id)}
                      className="rounded-control p-1 text-mist hover:bg-wing hover:text-moon"
                      aria-label={`Cancel the ${o.side} order for ${o.coin}`}
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-mist">Nothing waiting. A limit order stays here until the market reaches its price.</p>
        )}
      </section>

      <section>
        <h2 className="mb-2 font-sans text-base font-semibold tracking-normal [font-stretch:100%]">Trades</h2>
        {fills.length ? (
          <table className="w-full text-right">
            <Head columns={['Price', 'Amount', 'Profit', 'When']} />
            <tbody>
              {[...fills]
                .sort((a, b) => b.time - a.time)
                .map((f) => (
                  <tr key={f.id} className="border-t border-quill">
                    <What {...f} />
                    <td className={cell}>{price(coinById.get(f.coin)!, f.price)}</td>
                    <td className={cell}>{amount(coinById.get(f.coin)!, f.qty)}</td>
                    <td className={`${cell} ${toneOf(f.profit ?? 0)}`}>{f.profit !== undefined && signedUsd(f.profit)}</td>
                    <td className={`${cell} whitespace-nowrap text-mist`}>{when(f.time)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        ) : (
          <p className="text-mist">No trades yet. Your first one will show up here.</p>
        )}
      </section>
    </div>
  )
}

function Head({ columns }: { columns: string[] }) {
  return (
    <thead className="text-mist">
      <tr>
        <th className={`${cell} text-left`}>Order</th>
        {columns.map((name, i) => (
          <th key={i} className={cell}>
            {name || <span className="sr-only">Cancel</span>}
          </th>
        ))}
      </tr>
    </thead>
  )
}

function What({ side, coin }: Order) {
  return (
    <td className={`${cell} text-left whitespace-nowrap`}>
      <span className={side === 'buy' ? 'text-rise' : 'text-fall'}>{side === 'buy' ? 'Buy' : 'Sell'}</span>{' '}
      <Link to={`/trade/${coin}`} className="font-semibold underline-offset-4 hover:underline">
        {coin}
      </Link>
    </td>
  )
}
