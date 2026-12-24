import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api } from '../account/api'
import { useAccount } from '../account/useAccount'

interface Message {
  role: 'user' | 'model'
  text: string
}

export default function Assistant() {
  const user = useAccount((s) => s.user)
  const [messages, setMessages] = useState<Message[]>([])
  const [question, setQuestion] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [messages, busy])

  if (user === null) return <Navigate to="/account" replace />

  async function ask(event: FormEvent) {
    event.preventDefault()
    const text = question.trim()
    if (!text || busy) return
    const history: Message[] = [...messages, { role: 'user', text }]
    setMessages(history)
    setQuestion('')
    setError('')
    setBusy(true)
    try {
      const { text: answer } = await api<{ text: string }>('/chat', { messages: history.slice(-29) })
      setMessages([...history, { role: 'model', text: answer.replace(/\*\*(.*?)\*\*/g, '$1') }])
    } catch (e) {
      // Put the question back so it can be sent again.
      setMessages(messages)
      setQuestion(text)
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <title>Assistant on RAVEN</title>
      <div className="mx-auto max-w-3xl px-2 pt-10 pb-8 sm:px-8">
        <h1 className="px-2 pb-8 sm:px-0 text-5xl">Ask the assistant</h1>
        <div className="panel flex h-[min(38rem,70svh)] flex-col p-5">
          <div className="flex-1 space-y-4 overflow-y-auto pr-2" aria-live="polite">
            {!messages.length && (
              <p className="text-mist">Ask about RAVEN or how markets work. It doesn’t give investment advice.</p>
            )}
            {messages.map((m, i) => (
              <p
                key={i}
                className={`max-w-[85%] whitespace-pre-line ${m.role === 'user' ? 'ml-auto w-fit rounded-control bg-wing px-4 py-2.5' : ''}`}
              >
                {m.text}
              </p>
            ))}
            {busy && <p className="text-mist">Thinking</p>}
            {error && <p className="text-fall">{error}</p>}
            <div ref={end} />
          </div>
          <form onSubmit={ask} className="mt-4 flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              aria-label="Your question"
              maxLength={2000}
              className="min-w-0 flex-1 rounded-control bg-wing px-3 py-2.5 focus-visible:outline-star"
            />
            <button disabled={busy || !question.trim()} className="rounded-control bg-go px-5 font-semibold text-moon disabled:opacity-60">
              Ask
            </button>
          </form>
        </div>
      </div>
    </>
  )
}
