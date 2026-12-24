import { useQuery } from '@tanstack/react-query'
import {
  CandlestickSeries,
  createChart,
  createSeriesMarkers,
  HistogramSeries,
  type IPriceLine,
  LineStyle,
  type UTCTimestamp,
} from 'lightweight-charts'
import { useEffect, useRef, useState } from 'react'
import { amount, price } from '../lib/format'
import { type Candle, fetchCandles, type Interval, intervals } from '../market/api'
import type { Coin } from '../market/coins'
import { subscribe, useConnection } from '../market/stream'
import { usePaper } from '../paper/usePaper'

const color = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`)

function draw(box: HTMLElement) {
  const chart = createChart(box, {
    autoSize: true,
    layout: { background: { color: 'transparent' }, textColor: color('mist'), fontFamily: getComputedStyle(box).fontFamily, fontSize: 12 },
    grid: { vertLines: { visible: false }, horzLines: { color: color('wing') } },
    rightPriceScale: { borderVisible: false },
    timeScale: { borderVisible: false },
    crosshair: { horzLine: { labelBackgroundColor: color('quill') }, vertLine: { labelBackgroundColor: color('quill') } },
  })
  const [up, down] = [color('rise'), color('fall')]
  const candles = chart.addSeries(CandlestickSeries, {
    upColor: up,
    downColor: down,
    wickUpColor: up,
    wickDownColor: down,
    borderVisible: false,
  })
  const volume = chart.addSeries(HistogramSeries, { priceScaleId: '', priceLineVisible: false, lastValueVisible: false })
  volume.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } })
  return { chart, candles, volume, markers: createSeriesMarkers(candles, []), lines: [] as IPriceLine[] }
}

// The library draws every time as UTC, so shorter candles are shifted to the visitor's clock.
const local = (time: number, interval: Interval) =>
  (interval === '1d' ? time : time - new Date(time * 1000).getTimezoneOffset() * 60) as UTCTimestamp

export default function Chart({ coin, interval }: { coin: Coin; interval: Interval }) {
  const box = useRef<HTMLDivElement>(null)
  const [view, setView] = useState<ReturnType<typeof draw>>()
  const { data, error, refetch } = useQuery({
    queryKey: ['candles', coin.id, interval],
    queryFn: () => fetchCandles(coin.id, interval),
  })

  useEffect(() => {
    const drawn = draw(box.current!)
    setView(drawn)
    return () => drawn.chart.remove()
  }, [])

  useEffect(() => {
    if (!view || !data) return
    const bar = (c: Candle) => ({ ...c, time: local(c.time, interval) })
    const volume = (c: Candle) => ({
      time: local(c.time, interval),
      value: c.volume,
      color: color(c.close >= c.open ? 'rise' : 'fall') + '55',
    })
    view.candles.applyOptions({
      priceFormat: { type: 'price', precision: Math.round(-Math.log10(coin.tick)), minMove: coin.tick },
    })
    view.candles.setData(data.map(bar))
    view.volume.setData(data.map(volume))
    view.chart.applyOptions({
      timeScale: { timeVisible: interval !== '1d' },
      localization: { priceFormatter: (value: number) => price(coin, value) },
    })
    const shown = Math.min(110, Math.round(box.current!.clientWidth / 8))
    view.chart.timeScale().setVisibleLogicalRange({ from: data.length - shown, to: data.length + 4 })

    let last = data[data.length - 1].time
    return subscribe<{ k: Record<'o' | 'h' | 'l' | 'c' | 'v', string> & { t: number } }>(
      `${coin.id.toLowerCase()}usdt@kline_${interval}`,
      ({ k }) => {
        const time = k.t / 1000
        // A candle closed between the request and the stream: ask again instead of leaving a hole.
        if (time > last + intervals[interval]) void refetch()
        if (time < last) return
        last = time
        const candle = { time, open: +k.o, high: +k.h, low: +k.l, close: +k.c, volume: +k.v }
        view.candles.update(bar(candle))
        view.volume.update(volume(candle))
      },
    )
  }, [view, data, coin, interval, refetch])

  // The trader's own trades and waiting orders, on the chart.
  const fills = usePaper((p) => p.fills)
  const orders = usePaper((p) => p.orders)
  useEffect(() => {
    if (!view || !data) return
    const seconds = intervals[interval]
    view.markers.setMarkers(
      fills
        .filter((f) => f.coin === coin.id)
        .sort((a, b) => a.time - b.time)
        .map((f) => ({
          time: local(Math.floor(f.time / 1000 / seconds) * seconds, interval),
          position: f.side === 'buy' ? 'belowBar' : 'aboveBar',
          shape: f.side === 'buy' ? 'arrowUp' : 'arrowDown',
          color: color('star'),
          text: f.side === 'buy' ? 'Buy' : 'Sell',
        })),
    )
    view.lines.forEach((line) => view.candles.removePriceLine(line))
    view.lines = orders
      .filter((o) => o.coin === coin.id)
      .map((o) =>
        view.candles.createPriceLine({
          price: o.price,
          color: color('star'),
          lineStyle: LineStyle.Dashed,
          title: `${o.side === 'buy' ? 'Buy' : 'Sell'} ${amount(coin, o.qty)}`,
        }),
      )
  }, [view, data, fills, orders, coin, interval])

  // Whatever happened while the connection was down is missing from the chart.
  const connection = useConnection((c) => c.state)
  const wasLost = useRef(false)
  useEffect(() => {
    if (connection === 'live' && wasLost.current) void refetch()
    wasLost.current = connection === 'lost'
  }, [connection, refetch])

  return (
    <div className="relative size-full">
      <div ref={box} className="size-full" />
      {!data && (
        <p className="absolute inset-0 z-10 grid place-content-center gap-3 text-center text-mist" role="status">
          {error ? (
            <>
              Binance didn’t send the chart.
              <button onClick={() => refetch()} className="font-semibold text-star underline underline-offset-4">
                Try again
              </button>
            </>
          ) : (
            'Loading the chart'
          )}
        </p>
      )}
    </div>
  )
}
