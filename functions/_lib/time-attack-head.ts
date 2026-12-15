import { decode, encode } from 'fast-png'
import { readBoundedBytes, SKIN_HASH_PATTERN } from './time-attack.ts'

// Minecraft skins are 64x64 (or the legacy 64x32). The head is the 8x8 face at (8,8)
// with the hat layer at (40,8) composited over it; both positions are the same in 64x32.
export const HEAD_FETCH_TIMEOUT_MS = 5000
export const SKIN_MAX_BYTES = 256 * 1024

type Pixel = [number, number, number, number]

function pixelAt(
  data: ArrayLike<number>,
  width: number,
  channels: number,
  x: number,
  y: number,
): Pixel {
  const index = (y * width + x) * channels
  return [
    data[index],
    data[index + 1],
    data[index + 2],
    channels === 4 ? data[index + 3] : 255,
  ]
}

// Source-over alpha compositing of the hat (top) onto the face (bottom).
function composite(top: Pixel, bottom: Pixel): Pixel {
  const topAlpha = top[3] / 255
  const bottomAlpha = bottom[3] / 255
  const outAlpha = topAlpha + bottomAlpha * (1 - topAlpha)
  if (outAlpha === 0) return [0, 0, 0, 0]
  const channel = (index: number) =>
    Math.round(
      (top[index] * topAlpha + bottom[index] * bottomAlpha * (1 - topAlpha)) /
        outAlpha,
    )
  return [channel(0), channel(1), channel(2), Math.round(outAlpha * 255)]
}

export function renderHeadPng(skinPng: Uint8Array): Uint8Array {
  const skin = decode(skinPng)
  if (
    skin.depth !== 8 ||
    skin.palette ||
    (skin.channels !== 3 && skin.channels !== 4)
  )
    throw new Error('unsupported_format')
  if (skin.width !== 64 || (skin.height !== 64 && skin.height !== 32))
    throw new Error('unsupported_size')
  const output = new Uint8Array(8 * 8 * 4)
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      const face = pixelAt(skin.data, skin.width, skin.channels, 8 + x, 8 + y)
      const hat = pixelAt(skin.data, skin.width, skin.channels, 40 + x, 8 + y)
      output.set(composite(hat, face), (y * 8 + x) * 4)
    }
  return encode({ width: 8, height: 8, channels: 4, depth: 8, data: output })
}

// The redirect is not followed, so only the texture host's direct 200 response is used.
export async function fetchSkinPng(hash: string): Promise<Uint8Array> {
  if (!SKIN_HASH_PATTERN.test(hash)) throw new Error('hash')
  const response = await fetch(
    `https://textures.minecraft.net/texture/${hash}`,
    {
      headers: { accept: 'image/png' },
      redirect: 'manual',
      signal: AbortSignal.timeout(HEAD_FETCH_TIMEOUT_MS),
    },
  )
  if (response.status !== 200) throw new Error('upstream')
  const bytes = await readBoundedBytes(response.body, SKIN_MAX_BYTES)
  if (!bytes) throw new Error('size')
  return bytes
}
