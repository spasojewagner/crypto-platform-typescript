// Accounts and the assistant need the server. Without VITE_API_URL a production build leaves them out,
// and everything else works straight from Binance.
export const hasApi = import.meta.env.DEV || Boolean(import.meta.env.VITE_API_URL)

const BASE: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

/** Calls the server with the session cookie. Throws the server's own message when it refuses. */
export async function api<T>(path: string, body?: object, method = body ? 'POST' : 'GET'): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE}/api${path}`, {
      method,
      credentials: 'include',
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
  } catch {
    throw new Error('The server isn’t answering. Try again in a moment.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error ?? `The server answered with ${response.status}.`)
  return data
}
