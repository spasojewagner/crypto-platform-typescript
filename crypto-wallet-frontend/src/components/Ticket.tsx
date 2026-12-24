import { type FormEvent, useState } from 'react'
import { amount as coinAmount, percent, price, signedUsd, toneOf, usd } from '../lib/format'
import type { Book } from '../market/api'
import type { Coin } from '../market/coins'
import { useTickers } from '../market/useTickers'
import { FEE, floorTo, freeCash, freeCoins, quote, type Side, type Ticket as Order, TOO_THIN } from '../paper/engine'
import { usePaper } from '../paper/usePaper'
import Choice from './Choice'

interface Props {
  coin: Coin
  book?: Book
  /** The limit price as typed, or undefined for a market order */
  limit?: string
  onLimit: (limit?: string) => void
}

export default function Ticket({ coin, book, limit, onLimit }: Props) {
  const paper = usePaper()
  const [side, setSide] = useState<Side>('buy')
  const [amount, setAmount] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ text: string; bad?: boolean }>()

  const buying = side === 'buy'
  const unit = buying ? 'USDT' : coin.id
  const held = paper.holdings[coin.id]
  const value = useTickers((t) => held && t[coin.id] && t[coin.id]!.price * held.qty)
  const free = buying ? freeCash(paper) : freeCoins(paper, coin.id)
  const order: Order = { coin, side, amount: Number(amount), ...(limit !== undefined && { limit: Number(limit) }) }

  let preview: ReturnType<typeof quote> | undefined
  let problem: string | undefined
  if (book && amount) {
    try {
      preview = quote(paper, order, book)
    } catch (e) {
      problem = (e as Error).message
      // Only 20 levels are on screen. The real order is matched against 100.
      if (problem === TOO_THIN) problem = 'Bigger than the orders on screen. The price is worked out when you place it.'
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    const before = usePaper.getState()
    setBusy(true)
    try {
      await before.trade(order)
      const { fills, orders } = usePaper.getState()
      const fill = fills[0] !== before.fills[0] && fills[0]
      const waiting = orders[0] !== before.orders[0] && orders[0]
      const text = [
        fill && `${buying ? 'Bought' : 'Sold'} ${coinAmount(coin, fill.qty)} ${coin.id} at ${price(coin, fill.price)}.`,
        waiting && `${coinAmount(coin, waiting.qty)} ${coin.id} waits for ${price(coin, waiting.price)}.`,
      ]
      setNote({ text: text.filter(Boolean).join(' ') })
      setAmount('')
    } catch (e) {
      const offline = e instanceof TypeError || (e as Error).message.startsWith('Binance')
      setNote({
        text: offline ? 'Binance didn’t answer, so nothing was traded. Try again.' : (e as Error).message,
        bad: true,
      })
    } finally {
      setBusy(false)
    }
  }

  const change = (apply: () => void) => {
    setNote(undefined)
    apply()
  }

  return (
    <form onSubmit={submit} className="flex h-full flex-col gap-4 p-4">
      <Choice
        legend="Side"
        options={{ buy: 'Buy', sell: 'Sell' }}
        value={side}
        onChange={(next) => change(() => (setSide(next), setAmount('')))}
        tone={(option) => (option === 'buy' ? 'bg-rise text-raven' : 'bg-fall text-raven')}
      />
      <Choice
        legend="Order type"
        options={{ market: 'Market', limit: 'Limit' }}
        value={limit === undefined ? 'market' : 'limit'}
        onChange={(type) =>
          change(() => onLimit(type === 'limit' ? String((buying ? book?.bids : book?.asks)?.[0]?.[0] ?? '') : undefined))
        }
      />

      {limit !== undefined && (
        <Field label={buying ? 'Buy at or below' : 'Sell at or above'} unit="USDT" value={limit} onChange={(v) => change(() => onLimit(v))} />
      )}
      <Field label={buying ? 'Spend' : 'Sell'} unit={unit} value={amount} onChange={(v) => change(() => setAmount(v))} />

      <div className="grid grid-cols-4 gap-2">
        {[0.25, 0.5, 0.75, 1].map((part) => (
          <button
            key={part}
            type="button"
            disabled={!free}
            onClick={() => change(() => setAmount(String(floorTo(free * part, buying ? 0.01 : coin.step))))}
            className="rounded-control bg-wing py-1.5 text-sm hover:bg-quill disabled:opacity-50 disabled:hover:bg-wing"
          >
            {part * 100}%
          </button>
        ))}
      </div>

      <dl className="grid grid-cols-[1fr_auto] gap-y-1.5 text-sm">
        <Line label="Available">{buying ? usd(free) : `${coinAmount(coin, free)} ${coin.id}`}</Line>
        {preview && (
          <>
            <Line label={buying ? 'You get' : 'You receive'}>
              {buying
                ? `${coinAmount(coin, preview.qty)} ${coin.id}`
                : usd((preview.now.cost + (preview.qty - preview.now.qty) * (order.limit ?? 0)) * (1 - FEE))}
            </Line>
            {preview.now.qty > 0 && (
              <>
                <Line label="Average price">{price(coin, preview.now.cost / preview.now.qty)}</Line>
                <Line label="Slippage">{percent(preview.slippage, 3).replace('+', '')}</Line>
              </>
            )}
            {preview.now.qty < preview.qty && (
              <Line label="Waits in the book">{`${coinAmount(coin, preview.qty - preview.now.qty)} ${coin.id}`}</Line>
            )}
            <Line label="Fee, 0.1%">
              {usd((preview.now.cost + (preview.qty - preview.now.qty) * (order.limit ?? 0)) * FEE)}
            </Line>
          </>
        )}
      </dl>

      <div className="grid gap-3">
        <button
          disabled={busy || !amount}
          className={`rounded-control py-3 font-semibold text-raven transition-transform active:scale-[0.98] disabled:opacity-60 ${buying ? 'bg-rise' : 'bg-fall'}`}
        >
          {busy ? 'Matching' : limit === undefined ? `${buying ? 'Buy' : 'Sell'} ${coin.id}` : `Place ${side} order`}
        </button>
        <p role="status" className={`min-h-10 text-sm ${note?.bad ? 'text-fall' : note ? 'text-star' : 'text-mist'}`}>
          {note?.text ?? problem}
        </p>
      </div>

      {held && value !== undefined && (
        <dl className="mt-auto grid grid-cols-[1fr_auto] gap-y-1.5 border-t border-quill pt-4 text-sm">
          <Line label={`Your ${coin.name}`}>{`${coinAmount(coin, held.qty)} ${coin.id}`}</Line>
          <Line label="Worth">{usd(value)}</Line>
          <Line label="Profit" className={toneOf(value - held.cost)}>
            {signedUsd(value - held.cost)}
          </Line>
        </dl>
      )}
    </form>
  )
}

function Field(props: { label: string; unit: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid gap-1.5 text-sm">
      <span className="text-mist">{props.label}</span>
      <span className="flex items-center rounded-control bg-wing px-3 has-focus-visible:outline-2 has-focus-visible:outline-star">
        <input
          type="number"
          inputMode="decimal"
          min="0"
          step="any"
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          className="w-full [appearance:textfield] py-2.5 text-base outline-none [&::-webkit-inner-spin-button]:appearance-none"
        />
        <span className="text-mist">{props.unit}</span>
      </span>
    </label>
  )
}

function Line({ label, children, className = '' }: { label: string; children: string; className?: string }) {
  return (
    <>
      <dt className="text-mist">{label}</dt>
      <dd className={`text-right ${className}`}>{children}</dd>
    </>
  )
}
