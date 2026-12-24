/**
 * Builds the favicon, app icons and default OG image in public/ from the approved logo files in
 * docs/design/logo. Run after the logo changes: `pnpm brand:assets`. The output is committed.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

import sharp from 'sharp'

import { COLORS } from '../src/design/colors'

const ROOT = path.resolve(import.meta.dirname, '..')
const LOGO = path.join(ROOT, 'docs', 'design', 'logo')
const OUT = path.join(ROOT, 'public')

const logo = (name: string) => readFileSync(path.join(LOGO, `${name}.svg`), 'utf8')

/** The markup inside the root <svg>, without its <title>. */
const inner = (svg: string) =>
  svg
    .replace(/^[\s\S]*?<svg[^>]*>/, '')
    .replace(/<\/svg>\s*$/, '')
    .replace(/<title>[\s\S]*?<\/title>/, '')

const png = (svg: string, size: number) =>
  sharp(Buffer.from(svg), { density: 300 }).resize(size, size).png().toBuffer()

/** An .ico file holding PNG images, which every current browser reads. */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16)
    entry.writeUInt8(size >= 256 ? 0 : size, 0)
    entry.writeUInt8(size >= 256 ? 0 : size, 1)
    entry.writeUInt16LE(1, 4)
    entry.writeUInt16LE(32, 6)
    entry.writeUInt32LE(data.length, 8)
    entry.writeUInt32LE(offset, 12)
    offset += data.length
    return entry
  })
  return Buffer.concat([header, ...entries, ...images.map(({ data }) => data)])
}

async function main() {
  mkdirSync(OUT, { recursive: true })

  const icon = logo('moubine-icon')
  // iOS rounds the corners itself: the touch icon is the same drawing on a full square.
  const squareIcon = icon
    .replace(/<clipPath[\s\S]*?<\/clipPath>/, '')
    .replace(' clip-path="url(#r)"', '')
  const maskable = logo('moubine-icon-maskable')

  writeFileSync(path.join(OUT, 'icon.svg'), icon)
  writeFileSync(path.join(OUT, 'apple-touch-icon.png'), await png(squareIcon, 180))
  writeFileSync(path.join(OUT, 'icon-192.png'), await png(icon, 192))
  writeFileSync(path.join(OUT, 'icon-512.png'), await png(icon, 512))
  writeFileSync(path.join(OUT, 'icon-maskable-512.png'), await png(maskable, 512))

  const sizes = [16, 32, 48]
  const icoImages = await Promise.all(
    sizes.map(async (size) => ({ size, data: await png(icon, size) })),
  )
  writeFileSync(path.join(OUT, 'favicon.ico'), ico(icoImages))

  // Default share image: the full logo inside the arch, on green, like the identity screen.
  const width = 1200
  const height = 630
  const archWidth = 560
  const archX = (width - archWidth) / 2
  const archTop = 70
  const logoHeight = 320
  const logoWidth = (logoHeight * 1200) / 1290
  const og = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" fill="${COLORS.green}"/>
  <path d="M${archX} ${height}V${archTop + archWidth / 2}A${archWidth / 2} ${archWidth / 2} 0 0 1 ${archX + archWidth} ${archTop + archWidth / 2}V${height}Z" fill="${COLORS['green-light']}"/>
  <svg x="${(width - logoWidth) / 2}" y="${archTop + 133}" width="${logoWidth}" height="${logoHeight}" viewBox="0 0 1200 1290">${inner(logo('moubine-full-on-dark'))}</svg>
</svg>`
  writeFileSync(
    path.join(OUT, 'og.png'),
    await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toBuffer(),
  )

  console.log('Brand assets written to public/')
}

await main()
