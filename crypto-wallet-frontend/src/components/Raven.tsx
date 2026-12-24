import { useEffect, useId, useRef } from 'react'
import { useBreadth, useTickers } from '../market/useTickers'
import { beak, body, sheen } from './raven-shapes'

const STAR = 'M0-86C8-30 30-8 84 0C30 8 8 30 0 86C-8 30-30 8-84 0C-30-8-8-30 0-86Z'

/**
 * The raven watches the market. Its left eye is a moon that fills as more coins rise, its right eye glints
 * with every new Bitcoin price. Both stay shut until prices arrive.
 */
export default function Raven({ className, live }: { className?: string; live?: boolean }) {
  const id = useId()
  const feathers = useRef<SVGLinearGradientElement>(null)
  const breadth = useBreadth()
  const bitcoin = useTickers((t) => t.BTC?.price)

  // Real raven feathers change colour with the angle you see them from.
  useEffect(() => {
    if (!live || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const turn = (e: PointerEvent) => {
      const x = e.clientX / innerWidth - 0.5
      const y = e.clientY / innerHeight - 0.5
      feathers.current?.setAttribute('gradientTransform', `translate(${x * 0.5} ${y * 0.4})`)
    }
    window.addEventListener('pointermove', turn, { passive: true })
    return () => window.removeEventListener('pointermove', turn)
  }, [live])

  return (
    <svg viewBox="0 0 1024 1024" className={className} aria-hidden="true">
      <defs>
        <linearGradient ref={feathers} id={id} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#6a4fa8" />
          <stop offset="0.35" stopColor="#3d4a9e" />
          <stop offset="0.7" stopColor="#246a86" />
          <stop offset="1" stopColor="#2a7f6c" />
        </linearGradient>
      </defs>
      <path d={body} className="fill-raven" />
      <path d={sheen} fill={`url(#${id})`} />
      <path d={beak} fill="#b9b4d6" />
      {/* The brow hides the upper half of the moon, so its shadow only has to slide off the lower one. */}
      <g transform="translate(329 320) rotate(36.5)">
        <path d="M-63 0A63 63 0 0 0 63 0Z" className="fill-moon" />
        <ellipse
          rx="64"
          ry="64"
          className="fill-raven transition-transform duration-1000 ease-out"
          style={{ transform: `scaleY(${breadth ? 0.8 * (1 - breadth.share) : 1.02})` }}
        />
      </g>
      <g transform="translate(711 338)">
        <path
          key={live ? bitcoin : undefined}
          d={STAR}
          className={`fill-star ${!breadth ? 'scale-0' : live ? 'glint' : ''}`}
        />
      </g>
    </svg>
  )
}
