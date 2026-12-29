import { encode } from 'uqr'

/**
 * A QR code drawn on the server as one SVG path: no script, no image file, and it is in the HTML
 * for any reader. Dark modules on white with the 4-module quiet zone scanners need.
 */
export function QrCode({
  value,
  label,
  className,
}: {
  value: string
  label: string
  className?: string
}) {
  const { data, size } = encode(value, { ecc: 'M', border: 0 })
  const margin = 4
  let path = ''
  data.forEach((row, y) =>
    row.forEach((dark, x) => {
      if (dark) path += `M${x + margin} ${y + margin}h1v1h-1z`
    }),
  )
  const side = size + margin * 2
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${side} ${side}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <rect width={side} height={side} className="fill-white" />
      <path d={path} className="fill-green-deep" />
    </svg>
  )
}
