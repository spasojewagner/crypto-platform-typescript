import { create } from 'zustand'

// Binance's public market data service. Unlike api.binance.com it also answers visitors from the US.
const URL = 'wss://data-stream.binance.vision/stream'

type Handler = (data: unknown) => void

export const useConnection = create<{ state: 'connecting' | 'live' | 'lost' }>(() => ({ state: 'connecting' }))

const handlers = new Map<string, Set<Handler>>()
let socket: WebSocket | undefined
let active = new Set<string>()
let requestId = 1
let retries = 0
let timer: ReturnType<typeof setTimeout> | undefined

/** Listens to one Binance stream. Every component shares a single socket. */
export function subscribe<T>(stream: string, handler: (data: T) => void): () => void {
  const listeners = handlers.get(stream) ?? new Set()
  listeners.add(handler as Handler)
  handlers.set(stream, listeners)
  if (socket) scheduleSync()
  else connect()

  return () => {
    listeners.delete(handler as Handler)
    if (!listeners.size && handlers.get(stream) === listeners) handlers.delete(stream)
    scheduleSync()
  }
}

// Binance drops clients that send more than five messages a second, so changes go out together.
function scheduleSync() {
  clearTimeout(timer)
  timer = setTimeout(sync, 60)
}

function sync() {
  if (socket?.readyState !== WebSocket.OPEN) return
  const wanted = new Set(handlers.keys())
  send('UNSUBSCRIBE', [...active].filter((s) => !wanted.has(s)))
  send('SUBSCRIBE', [...wanted].filter((s) => !active.has(s)))
  active = wanted
}

function send(method: string, params: string[]) {
  if (params.length) socket?.send(JSON.stringify({ method, params, id: requestId++ }))
}

function connect() {
  socket = new WebSocket(URL)
  socket.onopen = () => {
    retries = 0
    active = new Set()
    sync()
    useConnection.setState({ state: 'live' })
  }
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data) as { stream?: string; data?: unknown }
    if (message.stream) handlers.get(message.stream)?.forEach((handle) => handle(message.data))
  }
  socket.onclose = () => {
    useConnection.setState({ state: 'lost' })
    setTimeout(connect, Math.min(1000 * 2 ** retries++, 15_000))
  }
}
