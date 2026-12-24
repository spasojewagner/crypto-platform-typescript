import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { hasApi } from './account/api'
import { checkSession } from './account/useAccount'
import Layout from './components/Layout'
import { startTickers } from './market/useTickers'
import Home from './pages/Home'
import Wallet from './pages/Wallet'
import { watchOrders } from './paper/usePaper'

// The chart library is only worth downloading at the desk, and account pages only exist with a server.
const Trade = lazy(() => import('./pages/Trade'))
const Account = lazy(() => import('./pages/Account'))
const Assistant = lazy(() => import('./pages/Assistant'))

export default function App() {
  useEffect(startTickers, [])
  useEffect(watchOrders, [])
  useEffect(() => {
    if (hasApi) void checkSession()
  }, [])

  return (
    <BrowserRouter>
      <Suspense>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="trade/:coin?" element={<Trade />} />
            <Route path="wallet" element={<Wallet />} />
            {hasApi && <Route path="account" element={<Account />} />}
            {hasApi && <Route path="assistant" element={<Assistant />} />}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
