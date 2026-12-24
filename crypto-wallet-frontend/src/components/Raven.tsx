import { useId } from 'react'
import { useBreadth, useTickers } from '../market/useTickers'
import { beak, body, sheen } from './raven-shapes'

const STAR = 'M0-86C8-30 30-8 84 0C30 8 8 30 0 86C-8 30-30 8-84 0C-30-8-8-30 0-86Z'

/**
 * The raven watches the market. Its left eye is a moon that fills as more coins rise, its right eye glints
 * with every new Bitcoin price. Both stay shut until prices arrive.
 */
export default function Raven({ className = '', live }: { className?: string; live?: boolean }) {
  const id = useId()
  const breadth = useBreadth()
  const bitcoin = useTickers((t) => t.BTC?.price)

  return (
    <svg viewBox="-6 -6 1036 1036" className={`${live ? 'power-on' : ''} ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-feathers`} x1="0.2" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#47474c" />
          <stop offset="1" stopColor="#29292d" />
        </linearGradient>
      </defs>
      {/* A thin rim of moonlight keeps the black bird apart from the night. */}
      <path d={body} className="fill-raven stroke-moon/45" strokeWidth="5" strokeLinejoin="round" />
      <path d={sheen} fill={`url(#${id}-feathers)`} />
      <path d={beak} fill="#97979c" />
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
          className={`fill-[#ffc56f] ${!breadth ? 'scale-0' : live ? 'glint' : ''}`}
        />
      </g>
      {live && (
        <>
          <clipPath id={`${id}-bird`}>
            <path d={body} />
          </clipPath>
          <pattern id={`${id}-lines`} width="100" height="150" patternUnits="userSpaceOnUse">
            <rect width="100" height="60" className="fill-moon/15" />
          </pattern>
          <g clipPath={`url(#${id}-bird)`}>
            <rect y="-200" width="1024" height="1424" fill={`url(#${id}-lines)`} className="scanlines opacity-0" />
          </g>
        </>
      )}
    </svg>
  )
}
