import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { hasApi } from '../account/api'
import { useAccount } from '../account/useAccount'
import { usd } from '../lib/format'
import { useConnection } from '../market/stream'
import { useTickers } from '../market/useTickers'
import { worth } from '../paper/engine'
import { usePaper } from '../paper/usePaper'
import Raven from './Raven'

const link = ({ isActive }: { isActive: boolean }) =>
  `font-semibold underline-offset-4 hover:underline ${isActive ? 'underline decoration-2' : ''}`

export default function Layout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = hash && document.querySelector(hash)
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-20 focus:m-3 focus:rounded-control focus:bg-raven focus:px-3 focus:py-2 focus:text-moon">
        Skip to content
      </a>
      <header className="mx-auto flex h-18 max-w-[1400px] items-center gap-5 px-4 sm:gap-8 sm:px-8">
        <Link to="/" className="mr-auto flex items-center gap-2.5" aria-label="RAVEN, home">
          <Raven className="size-10" />
          <span className="wide hidden text-lg sm:block">RAVEN</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-5 sm:gap-8">
          <Link to="/#markets" className="font-semibold underline-offset-4 hover:underline">
            Markets
          </Link>
          <NavLink to="/trade" className={link}>
            Trade
          </NavLink>
          <NavLink to="/wallet" className={link}>
            Wallet <Balance />
          </NavLink>
          {hasApi && <AccountLink />}
        </nav>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <Connection />
    </>
  )
}

function Balance() {
  const paper = usePaper()
  const tickers = useTickers()
  return <span className="ml-1 hidden font-normal sm:inline-block">{usd(worth(paper, (coin) => tickers[coin]?.price))}</span>
}

function AccountLink() {
  const user = useAccount((s) => s.user)
  return (
    <NavLink to="/account" className={link}>
      {user ? user.fullName.split(' ')[0] : 'Sign in'}
    </NavLink>
  )
}

function Connection() {
  const lost = useConnection((c) => c.state === 'lost')
  return (
    <p role="status" className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
      {lost && <span className="block rounded-control bg-star px-4 py-2 font-semibold">Prices are paused. Reconnecting.</span>}
    </p>
  )
}

export function Footer({ className = '' }: { className?: string }) {
  return (
    <footer className={`mx-auto flex max-w-[1400px] flex-wrap justify-between gap-x-10 gap-y-3 px-4 py-8 text-sm sm:px-8 ${className}`}>
      <p className="max-w-[62ch]">
        RAVEN is for practice. It isn’t an exchange, no real money moves and nothing here is investment advice. Prices
        come from Binance’s public market data.
      </p>
      <p className="flex gap-6">
        <a href="https://github.com/spasojewagner/crypto-platform-typescript" className="underline underline-offset-4">
          Source code
        </a>
        <a href="https://marko-spasojevic.vercel.app" className="underline underline-offset-4">
          Made by Marko Spasojević
        </a>
      </p>
    </footer>
  )
}
