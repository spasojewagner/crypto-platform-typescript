import Axios from 'axios';
import moment from 'moment';
import {
    ICoinDetails,
    IFormattedMarketCoin,
    IMarketChart,
    IMarketCoin,
} from '../interfaces';
import { API_URL } from './config';

const axios = Axios.create({
  baseURL: `${API_URL}/api/coins`,
})



//povezivanje za ostalo
export const axiosInstance = axios.create({
  baseURL: `${API_URL}/`,
  withCredentials: true,
});


// fetchMarketCurrencies
export async function fetchMarketCurrencies(): Promise<IFormattedMarketCoin[]> {
  const { data } = await axios.get('/markets', {
    params: {
      vs_currency: 'usd',
      order: 'market_cap_desc',
      per_page: 20,
      page: 1,
      sparkline: true,
      price_change_percentage: '7d',
      locale: 'en',
    },
  })

  return formatData(data)
}

// fetchMarketChart
export async function fetchMarketChart(
  id: string,
  days: number,
): Promise<IMarketChart> {
  const { data } = await axios.get(`/${id}/market_chart`, {
    params: {
      vs_currency: 'usd',
      days,
      interval: 'daily',
    },
  })

  return data
}

export async function fetchCoinDetails(id: string): Promise<ICoinDetails> {
  const { data } = await axios.get('/' + id)
  return data
}

function formatSparkline(sparkline: number[]) {
  const sevenDaysAgo = moment().subtract(7, 'd').unix()
  let formattedSparkline = sparkline.slice(-48).map((item, index) => {
    return {
      x: sevenDaysAgo + (index + 1) * 3600,
      y: item,
    }
  })

  return formattedSparkline
}

function formatData(data: IMarketCoin[]): IFormattedMarketCoin[] {
  let formattedData = []
  formattedData = data.map((item) => {
    const formattedSparkline = formatSparkline(item.sparkline_in_7d.price)

    const formattedItem: IFormattedMarketCoin = {
      ...item,
      sparkline_in_7d: {
        price: formattedSparkline,
      },
    }
    return formattedItem
  })
  return formattedData
}
