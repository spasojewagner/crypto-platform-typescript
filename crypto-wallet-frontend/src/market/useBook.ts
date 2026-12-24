import { useEffect, useState } from 'react'
import { type Book, fetchBook, parseBook, type RawBook } from './api'
import { subscribe } from './stream'

/** The best 20 levels on each side, once a second. Mount with a key per coin. */
export function useBook(coin: string) {
  const [book, setBook] = useState<Book>()
  useEffect(() => {
    // The stream sends its first book within a second; asking once makes the page feel instant.
    fetchBook(coin, 20)
      .then((first) => setBook((current) => current ?? first))
      .catch(() => {})
    return subscribe<RawBook>(`${coin.toLowerCase()}usdt@depth20`, (raw) => setBook(parseBook(raw)))
  }, [coin])
  return book
}
