import type { DistrictCode } from '@/types/api'

type Pt = [number, number]

/** Köşeleri yuvarlatılmış kapalı çokgen yolu (stilize, yumuşak hatlar). */
export function roundedPath(points: Pt[], radius = 14): string {
  const n = points.length
  const parts: string[] = []
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n]!
    const cur = points[i]!
    const next = points[(i + 1) % n]!
    const toPrev = unit(cur, prev)
    const toNext = unit(cur, next)
    const r = Math.min(radius, dist(cur, prev) / 2, dist(cur, next) / 2)
    const a: Pt = [cur[0] + toPrev[0] * r, cur[1] + toPrev[1] * r]
    const b: Pt = [cur[0] + toNext[0] * r, cur[1] + toNext[1] * r]
    parts.push(`${i === 0 ? 'M' : 'L'}${a[0].toFixed(1)} ${a[1].toFixed(1)}Q${cur[0]} ${cur[1]} ${b[0].toFixed(1)} ${b[1].toFixed(1)}`)
  }
  return parts.join('') + 'Z'
}

function dist(a: Pt, b: Pt) {
  return Math.hypot(a[0] - b[0], a[1] - b[1])
}
function unit(from: Pt, to: Pt): Pt {
  const d = dist(from, to) || 1
  return [(to[0] - from[0]) / d, (to[1] - from[1]) / d]
}

export const MAP_VIEWBOX = { width: 440, height: 400 }

interface Shape {
  points: Pt[]
  label: Pt
}

/** İstanbul'un 7 ilçesi: gerçek konuma sadık kalan sade, stilize bloklar. Boğaz ortadaki boşluk. */
export const SHAPES: Record<DistrictCode, Shape> = {
  sisli: { points: [[28, 70], [120, 32], [190, 40], [190, 128], [110, 135], [28, 120]], label: [105, 88] },
  besiktas: { points: [[190, 40], [228, 55], [234, 212], [160, 215], [145, 165], [190, 128]], label: [193, 185] },
  beyoglu: { points: [[28, 120], [110, 135], [190, 128], [145, 165], [160, 215], [60, 215], [28, 170]], label: [92, 177] },
  fatih: { points: [[60, 240], [185, 238], [236, 258], [226, 302], [130, 318], [60, 302]], label: [143, 275] },
  bakirkoy: { points: [[18, 240], [54, 240], [54, 302], [126, 320], [110, 370], [20, 350]], label: [60, 322] },
  uskudar: { points: [[266, 50], [332, 30], [415, 60], [420, 160], [335, 195], [266, 200]], label: [345, 112] },
  kadikoy: { points: [[266, 212], [335, 205], [420, 172], [425, 300], [330, 345], [272, 300]], label: [345, 262] },
}

export const DISTRICT_ORDER = Object.keys(SHAPES) as DistrictCode[]
