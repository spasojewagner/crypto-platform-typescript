import type { Coin } from '../market/coins'

const digits = (step: number) => Math.max(0, Math.round(-Math.log10(step)))
const number = (value: number, options: Intl.NumberFormatOptions) => value.toLocaleString('en-US', options)

export const price = (coin: Coin, value: number) =>
  number(value, { minimumFractionDigits: digits(coin.tick), maximumFractionDigits: digits(coin.tick) })
export const amount = (coin: Coin, value: number) => number(value, { maximumFractionDigits: digits(coin.step) })
export const usd = (value: number) => number(value, { style: 'currency', currency: 'USD' })
export const signedUsd = (value: number) =>
  number(value, { style: 'currency', currency: 'USD', signDisplay: 'exceptZero' })
export const percent = (ratio: number, places = 2) =>
  number(ratio, {
    style: 'percent',
    signDisplay: 'exceptZero',
    minimumFractionDigits: places,
    maximumFractionDigits: places,
  })
export const compact = (value: number) => number(value, { notation: 'compact', maximumSignificantDigits: 3 })
export const when = (time: number) =>
  new Date(time).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
/** The text colour for a gain or a loss */
export const toneOf = (value: number) => (value > 0 ? 'text-rise' : value < 0 ? 'text-fall' : '')
