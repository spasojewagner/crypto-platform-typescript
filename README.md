# Crypto Market Dashboard

[![CI](https://github.com/spasojewagner/crypto-platform-typescript/actions/workflows/ci.yml/badge.svg)](https://github.com/spasojewagner/crypto-platform-typescript/actions/workflows/ci.yml)

A crypto market dashboard with live prices. Signed-in users follow the top coins, open a coin's chart and details, and ask an AI support assistant. Accounts have email verification and invitation codes.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, ApexCharts, Recharts · Node.js, Express 5, Socket.IO, MongoDB with Mongoose · JWT in httpOnly cookies

## Features

- **Live prices.** The server keeps one Binance trade stream per coin and pushes every price to the browser over Socket.IO (`price_update_<coinId>`). If Binance is unreachable it falls back to CoinGecko every 10 seconds.
- **Market data.** Top coins by market cap with 7-day sparklines, coin details and price charts. CoinGecko is called by the server, never the browser, with a 60-second cache and a cool-down when CoinGecko rate-limits.
- **Accounts.** Sign-up and sign-in with a JWT in an httpOnly cookie, profile editing, email verification with a 6-digit code sent by email (valid for 2 minutes), and personal invitation codes with a count of invited users.
- **AI support assistant.** A chat page backed by Google Gemini. The browser talks to this API, which holds the key and limits each user to 20 messages a minute.
- **News.** Crypto headlines from newsdata.io on the home page, fetched and cached by the server.
- **Dashboard pages.** Markets overview, trade view with charts, analytics, community, and a demo wallet with a buy/sell panel (UI only, no real transactions).

## Security

- Passwords are hashed with bcrypt. Password, verification code and its expiry are never sent to the browser.
- Sign-in, sign-up and verification emails are rate limited.
- Changing your email sets the account back to unverified.
- API keys for Gemini and newsdata.io live only in the server's `.env`.
- `JWT_SECRET` is required in production.

## Running it locally

You need Node.js 20+ and MongoDB, either local or Atlas.

```bash
# API and price stream (http://localhost:4000)
cd crypto-wallet-backend
cp .env.example .env        # MONGO_URI, JWT_SECRET; EMAIL_*, GEMINI_API_KEY, NEWSDATA_API_KEY are optional
npm install
npm run dev

# Web app (http://localhost:5173)
cd ../crypto-wallet-frontend
npm install
npm run dev
```

- **Email codes** are sent from a Gmail account. `EMAIL_PASS` is a Gmail [app password](https://support.google.com/accounts/answer/185833), not the account password.
- **Without `GEMINI_API_KEY`**, the chatbot answers that it isn't configured. **Without `NEWSDATA_API_KEY`**, the news block shows an error. Everything else works.
- **If the API runs somewhere other than `localhost:4000`**, set `VITE_API_URL` in `crypto-wallet-frontend/.env`.

## API

| Route | |
|---|---|
| `POST /api/auth/register`, `/login`, `/logout` | session cookie |
| `GET /api/auth/check`, `PUT /api/auth/update-profile` | current user |
| `POST /api/auth/send-verification`, `/verify-email`, `GET /api/auth/verification-status` | email verification |
| `GET /api/auth/invitation-stats` | invitation code and invited users |
| `GET /api/coins/markets`, `/api/coins/:id`, `/api/coins/:id/market_chart` | CoinGecko proxy with cache |
| `POST /api/chat` | AI assistant (signed in) |
| `GET /api/news` | headlines (cached for 15 minutes) |

Socket.IO: the client emits `subscribe` / `unsubscribe` with a coin id and receives `price_update_<coinId>` with `{ price, timestamp }`.

## Project structure

```
crypto-wallet-backend/
  src/server.ts            Express app, CoinGecko proxy, Socket.IO and the Binance stream
  src/routes/              auth, chat (Gemini), news
  src/controllers/         accounts, verification, invitations
  src/utils/emailService.ts
crypto-wallet-frontend/
  src/components/          pages: welcome, auth, markets, trade, analytics, chatbot, profile
  src/http/                API client and socket
  src/store/               Zustand stores
```

GitHub Actions type-checks and builds both apps on every push.
