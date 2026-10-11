import { useQuery } from '@tanstack/react-query'
import { fetchMarketCurrencies } from '../../http/index'
import { IFormattedMarketCoin } from '../../interfaces'

function useMarketCoins() {
  const result = useQuery<IFormattedMarketCoin[]>({
    queryFn: fetchMarketCurrencies,
    queryKey: ['marketCoins'],
  })
  return result
}

export default useMarketCoins
