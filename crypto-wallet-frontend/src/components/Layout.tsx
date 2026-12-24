import { ChartCandlestick, ChartNoAxesColumn, CircleUserRound, House, type LucideIcon, WalletMinimal } from 'lucide-react'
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

const link = 'flex items-center gap-2 rounded-panel px-2 py-2 whitespace-nowrap transition-colors hover:bg-moon/10 aria-[current]:bg-moon/10 sm:px-4'
const icon = 'size-5 max-sm:hidden'

export default function Layout() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const target = hash && document.querySelector(hash)
    if (target) target.scrollIntoView()
    else window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname, hash])

  return (
    <div className="flex min-h-svh flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-40 focus:m-3 focus:rounded-control focus:bg-moon focus:px-3 focus:py-2 focus:text-raven">
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-moon/10 bg-raven/80 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-[1500px] items-center gap-2 px-3 sm:px-7">
          <Link to="/" className="mr-auto flex items-center gap-2" aria-label="RAVEN, home">
            <Raven className="size-13" />
            <span className="name text-2xl max-sm:hidden">RAVEN</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-0.5 sm:gap-2">
            <Item to="/" Icon={House} text="Home" className="max-lg:hidden" />
            {/* Leads to a place on the home page, so it is never the current one. */}
            <Link to="/#markets" className={link}>
              <ChartNoAxesColumn className={icon} aria-hidden />
              Markets
            </Link>
            <Item to="/trade" Icon={ChartCandlestick} text="Trade" />
            <Item to="/wallet" Icon={WalletMinimal} text="Wallet" />
            {hasApi && <AccountLink />}
          </nav>
          <Balance />
        </div>
      </header>
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <Connection />
    </div>
  )
}

function Item({ to, Icon, text, className = '' }: { to: string; Icon: LucideIcon; text: string; className?: string }) {
  return (
    <NavLink to={to} className={`${link} ${className}`}>
      <Icon className={icon} aria-hidden />
      {text}
    </NavLink>
  )
}

function Balance() {
  const paper = usePaper()
  const tickers = useTickers()
  return (
    <p className="ml-2 rounded-panel bg-linear-to-tr from-[#0f0c29] via-[#302b63] to-[#24243e] px-4 py-2 font-semibold tabular-nums max-lg:hidden">
      <span className="sr-only">Your wallet is worth </span>
      {usd(worth(paper, (coin) => tickers[coin]?.price))}
    </p>
  )
}

function AccountLink() {
  const user = useAccount((s) => s.user)
  return <Item to="/account" Icon={CircleUserRound} text={user ? user.fullName.split(' ')[0] : 'Sign in'} />
}

function Connection() {
  const lost = useConnection((c) => c.state === 'lost')
  return (
    <p role="status" className="fixed bottom-4 left-1/2 z-20 -translate-x-1/2">
      {lost && <span className="block rounded-control bg-star px-4 py-2 font-semibold text-raven">Prices are paused. Reconnecting.</span>}
    </p>
  )
}

function Footer() {
  return (
    <footer className="border-t border-moon/10 bg-raven/50">
      <div className="mx-auto flex max-w-[1400px] flex-wrap justify-between gap-x-10 gap-y-3 px-4 py-8 text-sm text-mist sm:px-8">
        <p className="max-w-[62ch]">
          <span className="name mb-1 block text-lg text-star">RAVEN</span>
          For practice. It isn’t an exchange, no real money moves and nothing here is investment advice. Prices come from
          Binance’s public market data.
        </p>
        <p className="flex gap-6 self-end">
          <a href="https://github.com/spasojewagner/crypto-platform-typescript" className="underline underline-offset-4 hover:text-moon">
            Source code
          </a>
          <a href="https://marko-spasojevic.vercel.app" className="underline underline-offset-4 hover:text-moon">
            Made by Marko Spasojević
          </a>
        </p>
      </div>
    </footer>
  )
}
