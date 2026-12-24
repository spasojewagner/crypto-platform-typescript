import type { Coin } from '../market/coins'

const icons = import.meta.glob<string>('../assets/coins/*.svg', { eager: true, query: '?url', import: 'default' })

export function CoinIcon({ coin, className = 'size-7' }: { coin: Coin; className?: string }) {
  return <img src={icons[`../assets/coins/${coin.id.toLowerCase()}.svg`]} alt="" className={`shrink-0 ${className}`} />
}

export function CoinName({ coin }: { coin: Coin }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <CoinIcon coin={coin} />
      <span className="truncate font-semibold">{coin.name}</span>
      {coin.id !== coin.name && <span className="hidden text-mist sm:inline">{coin.id}</span>}
    </span>
  )
}
