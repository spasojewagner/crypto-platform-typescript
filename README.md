# RAVEN

[![CI](https://github.com/spasojewagner/crypto-platform-typescript/actions/workflows/ci.yml/badge.svg)](https://github.com/spasojewagner/crypto-platform-typescript/actions/workflows/ci.yml)

Paper trading on the live crypto market. RAVEN streams Binance prices for 25 coins, fills your orders from the real order book and starts you with 10,000 virtual dollars. No account needed.

**Try it: [raven-markets.vercel.app](https://raven-markets.vercel.app)**

![The trading desk](docs/trade.jpg)

**Web app:** React 19, TypeScript, Vite, Tailwind CSS 4, Zustand, TanStack Query, Lightweight Charts, Vitest
**Server (optional):** Node.js, Express 5, MongoDB with Mongoose, JWT in httpOnly cookies, Google Gemini

## How it works

- **One socket.** Every component subscribes through [`market/stream.ts`](crypto-wallet-frontend/src/market/stream.ts), which shares a single WebSocket, batches subscriptions to stay under Binance's message limit and reconnects with a growing delay. The data comes from Binance's public market data service, which needs no key and also answers visitors from the US.
- **Market orders walk the book.** RAVEN takes a fresh copy of the order book and fills level by level, so a bigger order gets a worse average price. The ticket shows the average price and the slippage before you buy.
- **Limit orders wait.** They hold their money until the price is reached. The part that can trade right away does. If the tab was closed, RAVEN goes through the candles it missed and fills the orders that would have been filled.
- **The rules are pure functions.** Balances, fees, average cost and fills live in [`paper/engine.ts`](crypto-wallet-frontend/src/paper/engine.ts) and are covered by tests.
- **The wallet stays in the browser.** It is kept in local storage and stays in step across tabs.
- **The raven is a gauge.** Its left eye is a moon that fills as more coins rise, its right eye glints with every new Bitcoin price.

The optional server adds accounts: sign-up and sign-in, email verification with a six-digit code, invitation codes, and an assistant backed by Gemini. The public demo runs without it.

## Running it locally

You need Node.js 20 or newer. The web app is enough on its own:

```bash
cd crypto-wallet-frontend
npm install
npm run dev      # http://localhost:5173
npm test
```

For accounts and the assistant, start the server as well. It needs MongoDB.

```bash
cd crypto-wallet-backend
cp .env.example .env    # MONGO_URI and JWT_SECRET; EMAIL_* and GEMINI_API_KEY are optional
npm install
npm run dev             # http://localhost:4000
```

In production, build the web app with `VITE_API_URL` pointing to the server. Without it the account pages are left out.

## Security

- Passwords are hashed with bcrypt, and verification codes only ever leave the server by email.
- Sign-in, sign-up and verification are rate limited, and so is the assistant.
- Objects in request bodies can't act as MongoDB operators.
- The Gemini key stays on the server. `JWT_SECRET` is required in production.

## API

| Route | |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout` | session cookie |
| `GET /api/auth/check`, `PUT /api/auth/update-profile` | current user |
| `POST /api/auth/send-verification`, `/verify-email`, `GET /api/auth/verification-status` | email verification |
| `GET /api/auth/invitation-stats` | invitation code and who used it |
| `POST /api/chat` | assistant, signed in |

RAVEN is for practice. It isn't an exchange, no real money moves and nothing in it is investment advice. Coin icons are from [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons) (CC0).
