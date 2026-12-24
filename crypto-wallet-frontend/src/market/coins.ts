export interface Coin {
  id: string
  name: string
  /** Smallest price step */
  tick: number
  /** Smallest amount step */
  step: number
}

// Steps copied from Binance's exchangeInfo in December 2026.
const table: [id: string, name: string, tick: number, step: number][] = [
  ['BTC', 'Bitcoin', 0.01, 0.00001],
  ['ETH', 'Ethereum', 0.01, 0.0001],
  ['BNB', 'BNB', 0.1, 0.001],
  ['SOL', 'Solana', 0.01, 0.001],
  ['XRP', 'XRP', 0.0001, 0.1],
  ['DOGE', 'Dogecoin', 0.00001, 1],
  ['TRX', 'TRON', 0.0001, 0.1],
  ['ADA', 'Cardano', 0.0001, 0.1],
  ['LINK', 'Chainlink', 0.001, 0.01],
  ['AVAX', 'Avalanche', 0.001, 0.01],
  ['XLM', 'Stellar', 0.0001, 1],
  ['BCH', 'Bitcoin Cash', 0.1, 0.001],
  ['LTC', 'Litecoin', 0.01, 0.001],
  ['DOT', 'Polkadot', 0.001, 0.01],
  ['UNI', 'Uniswap', 0.001, 0.01],
  ['AAVE', 'Aave', 0.01, 0.001],
  ['ZEC', 'Zcash', 0.1, 0.001],
  ['ETC', 'Ethereum Classic', 0.01, 0.01],
  ['ICP', 'Internet Computer', 0.001, 0.01],
  ['ATOM', 'Cosmos', 0.001, 0.01],
  ['ALGO', 'Algorand', 0.0001, 1],
  ['FIL', 'Filecoin', 0.0001, 0.01],
  ['VET', 'VeChain', 0.000001, 0.1],
  ['DASH', 'Dash', 0.01, 0.001],
  ['XTZ', 'Tezos', 0.0001, 0.1],
]

export const coins: Coin[] = table.map(([id, name, tick, step]) => ({ id, name, tick, step }))
export const coinById = new Map(coins.map((c) => [c.id, c]))
