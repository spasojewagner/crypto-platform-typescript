import { useEffect, useRef } from 'react'
import { percent, price, toneOf } from '../lib/format'
import type { Coin } from '../market/coins'
import { changeOf, type Ticker } from '../market/useTickers'

/** A price that lights up for a moment when it moves. */
export function LivePrice({ coin, value }: { coin: Coin; value: number }) {
  const last = useRef(value)
  const move = value === last.current ? '' : value > last.current ? 'risen' : 'fallen'
  useEffect(() => {
    last.current = value
  }, [value])
  return (
    <span key={value} className={move}>
      {price(coin, value)}
    </span>
  )
}

export function Change({ ticker }: { ticker: Ticker }) {
  const change = changeOf(ticker)
  return <span className={toneOf(change)}>{percent(change)}</span>
}
