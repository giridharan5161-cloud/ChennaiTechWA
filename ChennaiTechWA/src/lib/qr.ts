/**
 * Pure TypeScript ISO/IEC 18004 QR Code generator (Byte mode, ECC Level L, Versions 1-6).
 * Generates a crisp, scannable SVG Data URL with zero external dependencies.
 */

interface VersionSpec {
  version: number
  size: number
  dataCodewords: number
  eccCodewords: number
  blocks: number
  alignCenters: number[]
}

// Versions 1-6 ECC Level L (single block for V1-2, 1-2 blocks for V3-6)
const VERSION_SPECS: VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, eccCodewords: 7, blocks: 1, alignCenters: [] },
  { version: 2, size: 25, dataCodewords: 34, eccCodewords: 10, blocks: 1, alignCenters: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, eccCodewords: 15, blocks: 1, alignCenters: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, eccCodewords: 20, blocks: 1, alignCenters: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, eccCodewords: 26, blocks: 1, alignCenters: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, eccCodewords: 18, blocks: 2, alignCenters: [6, 34] },
]

// GF(256) with primitive polynomial 0x11d
const GF_EXP = new Uint8Array(512)
const GF_LOG = new Uint8Array(256)
{
  let x = 1
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x
    GF_LOG[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11d
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255]
  }
}

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0
  return GF_EXP[GF_LOG[a] + GF_LOG[b]]
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1])
  for (let i = 0; i < degree; i++) {
    const next = new Uint8Array(poly.length + 1)
    const factor = GF_EXP[i]
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j]
      next[j + 1] ^= gfMul(poly[j], factor)
    }
    poly = next
  }
  return poly
}

function rsRemainder(data: Uint8Array, eccLen: number): Uint8Array {
  const gen = rsGeneratorPoly(eccLen)
  const res = new Uint8Array(data.length + eccLen)
  res.set(data)
  for (let i = 0; i < data.length; i++) {
    const coef = res[i]
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j++) {
        res[i + j] ^= gfMul(gen[j], coef)
      }
    }
  }
  return res.slice(data.length)
}

function selectVersion(byteLength: number): VersionSpec {
  // Overhead: 4 bits mode + 8 bits length + 4 bits terminator = 2 bytes
  for (const spec of VERSION_SPECS) {
    if (byteLength + 2 <= spec.dataCodewords) {
      return spec
    }
  }
  return VERSION_SPECS[VERSION_SPECS.length - 1]
}

function encodeDataCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = []
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) {
      bits.push((val >>> i) & 1)
    }
  }

  // Byte mode indicator (0100)
  pushBits(0b0100, 4)
  const maxBytes = spec.dataCodewords - 2
  const payload = bytes.slice(0, maxBytes)
  pushBits(payload.length, 8)
  for (const b of payload) {
    pushBits(b, 8)
  }

  const maxBits = spec.dataCodewords * 8
  const terminatorLen = Math.min(4, maxBits - bits.length)
  pushBits(0, terminatorLen)

  while (bits.length % 8 !== 0) bits.push(0)

  const codewords = new Uint8Array(spec.dataCodewords)
  let byteIdx = 0
  for (let i = 0; i < bits.length; i += 8) {
    let v = 0
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i + j]
    codewords[byteIdx++] = v
  }

  const pads = [0xec, 0x11]
  let padIdx = 0
  while (byteIdx < spec.dataCodewords) {
    codewords[byteIdx++] = pads[padIdx++ % 2]
  }
  return codewords
}

function buildFinalCodewords(data: Uint8Array, spec: VersionSpec): Uint8Array {
  const blockSize = Math.floor(spec.dataCodewords / spec.blocks)
  const dataBlocks: Uint8Array[] = []
  const eccBlocks: Uint8Array[] = []

  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.slice(b * blockSize, (b + 1) * blockSize)
    dataBlocks.push(slice)
    eccBlocks.push(rsRemainder(slice, spec.eccCodewords))
  }

  const out: number[] = []
  for (let i = 0; i < blockSize; i++) {
    for (let b = 0; b < spec.blocks; b++) out.push(dataBlocks[b][i])
  }
  for (let i = 0; i < spec.eccCodewords; i++) {
    for (let b = 0; b < spec.blocks; b++) out.push(eccBlocks[b][i])
  }
  return new Uint8Array(out)
}

function computeFormatBits(eccLevelBits: number, maskId: number): number {
  const data = (eccLevelBits << 3) | maskId
  let rem = data << 10
  const poly = 0b10100110111
  for (let i = 14; i >= 10; i--) {
    if ((rem >>> i) & 1) {
      rem ^= poly << (i - 10)
    }
  }
  return ((data << 10) | rem) ^ 0b101010000010010
}

function createMatrix(spec: VersionSpec) {
  const size = spec.size
  const modules = Array.from({ length: size }, () => new Int8Array(size))
  const reserved = Array.from({ length: size }, () => new Uint8Array(size))

  const setFixed = (r: number, c: number, val: number) => {
    if (r >= 0 && r < size && c >= 0 && c < size) {
      modules[r][c] = val
      reserved[r][c] = 1
    }
  }

  const placeFinder = (top: number, left: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        if (r === -1 || r === 7 || c === -1 || c === 7) {
          setFixed(top + r, left + c, 0)
        } else {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4
          setFixed(top + r, left + c, isBorder || isCenter ? 1 : 0)
        }
      }
    }
  }

  placeFinder(0, 0)
  placeFinder(0, size - 7)
  placeFinder(size - 7, 0)

  // Alignment patterns
  if (spec.alignCenters.length >= 2) {
    for (const rCenter of spec.alignCenters) {
      for (const cCenter of spec.alignCenters) {
        const overlapsFinder =
          (rCenter <= 8 && cCenter <= 8) ||
          (rCenter <= 8 && cCenter >= size - 9) ||
          (rCenter >= size - 9 && cCenter <= 8)
        if (overlapsFinder) continue
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            const val = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0) ? 1 : 0
            setFixed(rCenter + r, cCenter + c, val)
          }
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < size - 8; i++) {
    const bit = i % 2 === 0 ? 1 : 0
    if (!reserved[6][i]) setFixed(6, i, bit)
    if (!reserved[i][6]) setFixed(i, 6, bit)
  }

  // Dark module
  setFixed(4 * spec.version + 9, 8, 1)

  // Reserve format info strips
  for (let i = 0; i < 9; i++) {
    if (i !== 6) {
      reserved[8][i] = 1
      reserved[i][8] = 1
    }
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][size - 1 - i] = 1
    if (i < 7) reserved[size - 1 - i][8] = 1
  }

  return { modules, reserved }
}

function applyMaskAndFormat(
  baseModules: Int8Array[],
  reserved: Uint8Array[],
  codewords: Uint8Array,
  maskId: number
): Int8Array[] {
  const size = baseModules.length
  const grid = baseModules.map((row) => new Int8Array(row))

  const maskFn = (r: number, c: number): boolean => {
    switch (maskId) {
      case 0: return (r + c) % 2 === 0
      case 1: return r % 2 === 0
      case 2: return c % 3 === 0
      case 3: return (r + c) % 3 === 0
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0
    }
  }

  let bitIndex = 0
  const totalBits = codewords.length * 8
  let upward = true

  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col--
    for (let step = 0; step < size; step++) {
      const r = upward ? size - 1 - step : step
      for (let offset = 0; offset < 2; offset++) {
        const c = col - offset
        if (reserved[r][c]) continue
        let bit = 0
        if (bitIndex < totalBits) {
          const byteVal = codewords[bitIndex >>> 3]
          bit = (byteVal >>> (7 - (bitIndex & 7))) & 1
          bitIndex++
        }
        grid[r][c] = maskFn(r, c) ? bit ^ 1 : bit
      }
    }
    upward = !upward
  }

  // ECC Level L = 0b01
  const fmt = computeFormatBits(0b01, maskId)
  const getFmtBit = (i: number) => (fmt >>> i) & 1

  for (let i = 0; i <= 5; i++) grid[8][i] = getFmtBit(14 - i)
  grid[8][7] = getFmtBit(8)
  grid[8][8] = getFmtBit(7)
  grid[7][8] = getFmtBit(6)
  for (let i = 9; i <= 14; i++) grid[14 - i][8] = getFmtBit(14 - i)

  for (let i = 0; i <= 6; i++) grid[size - 1 - i][8] = getFmtBit(14 - i)
  for (let i = 0; i <= 7; i++) grid[8][size - 8 + i] = getFmtBit(7 - i)

  return grid
}

function scorePenalty(grid: Int8Array[]): number {
  const n = grid.length
  let penalty = 0

  for (let r = 0; r < n; r++) {
    let runRow = 1
    let runCol = 1
    for (let c = 1; c < n; c++) {
      if (grid[r][c] === grid[r][c - 1]) runRow++
      else {
        if (runRow >= 5) penalty += 3 + (runRow - 5)
        runRow = 1
      }
      if (grid[c][r] === grid[c - 1][r]) runCol++
      else {
        if (runCol >= 5) penalty += 3 + (runCol - 5)
        runCol = 1
      }
    }
    if (runRow >= 5) penalty += 3 + (runRow - 5)
    if (runCol >= 5) penalty += 3 + (runCol - 5)
  }

  for (let r = 0; r < n - 1; r++) {
    for (let c = 0; c < n - 1; c++) {
      const v = grid[r][c]
      if (v === grid[r][c + 1] && v === grid[r + 1][c] && v === grid[r + 1][c + 1]) {
        penalty += 3
      }
    }
  }

  return penalty
}

export function generateQrSvgDataUrl(text: string): string {
  const bytes = new TextEncoder().encode(text)
  const spec = selectVersion(bytes.length)
  const data = encodeDataCodewords(bytes, spec)
  const finalCodewords = buildFinalCodewords(data, spec)
  const { modules, reserved } = createMatrix(spec)

  let bestGrid = applyMaskAndFormat(modules, reserved, finalCodewords, 0)
  let bestScore = scorePenalty(bestGrid)

  for (let maskId = 1; maskId < 8; maskId++) {
    const candidate = applyMaskAndFormat(modules, reserved, finalCodewords, maskId)
    const s = scorePenalty(candidate)
    if (s < bestScore) {
      bestScore = s
      bestGrid = candidate
    }
  }

  const quiet = 4
  const dim = spec.size + quiet * 2
  const rects: string[] = []
  for (let r = 0; r < spec.size; r++) {
    for (let c = 0; c < spec.size; c++) {
      if (bestGrid[r][c] === 1) {
        rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1" height="1"/>`)
      }
    }
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges"><rect width="${dim}" height="${dim}" fill="#ffffff"/><g fill="#0f172a">${rects.join('')}</g></svg>`
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}
