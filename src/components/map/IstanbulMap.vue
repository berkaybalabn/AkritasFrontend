<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { DistrictCode, DistrictInfo, PlayerInfo } from '@/types/api'
import PawnToken from '@/components/ui/PawnToken.vue'
import { playerColors } from '@/data/avatars'
import { BACKGROUND, DISTRICT_GEO, MAP_VIEW } from './geoData'

const props = defineProps<{
  districts: DistrictInfo[]
  players: PlayerInfo[]
  /** Şu an tıklanabilir ilçeler */
  selectable?: DistrictCode[]
  selected?: DistrictCode | null
  /** Bakan oyuncu: fetih/kayıp animasyonlarının tonunu belirler */
  meId?: string
  /** Kilit rozetinin geçerliliği için maçtaki tur sayısı */
  turnCount?: number
}>()
const emit = defineEmits<{ select: [code: DistrictCode] }>()

const codes = Object.keys(DISTRICT_GEO) as DistrictCode[]
const byCode = computed(() => Object.fromEntries(props.districts.map((d) => [d.code, d])) as Record<DistrictCode, DistrictInfo>)
const colors = computed(() => playerColors(props.players))

const FREE = 'var(--color-free)'
function colorOf(ownerId: string | null | undefined): string {
  return (ownerId && colors.value[ownerId]) || FREE
}
const playerById = (id: string | null | undefined) => (id ? props.players.find((x) => x.id === id) : undefined)
function owner(code: DistrictCode): PlayerInfo | undefined {
  return playerById(byCode.value[code]?.owner_id)
}

const isSelectable = (code: DistrictCode) => props.selectable?.includes(code) ?? false
const hasSelection = computed(() => (props.selectable?.length ?? 0) > 0)
function pick(code: DistrictCode) {
  if (isSelectable(code)) emit('select', code)
}

// ------------------------------------------------------------------ fetih / düello animasyonu
const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
// Aşamalar: koşu (1.1 sn) → çarpışma (0.45 sn) → renk yayılması (2.4 sn) → oturma (0.4 sn). Fetihte yalnızca yayılma.
const CHARGE_MS = 1100 // saldıran piyon hedefe koşar
const CLASH_MS = 450 // çarpışma ile renk yayılmasının başlaması arası
const KNOCK_MS = 1000 // yenilen piyonun savrulması
const SWEEP_MS = 2400 // renk, ilçenin merkezinden dışa doğru yavaşça yayılır
const POP_AT_MS = 1500 // yayılma sırasında piyonun zıplayarak düşmesi
const SETTLE_MS = 400

interface Anim {
  code: DistrictCode
  from: string
  to: string
  start: number
  tone: 'gain' | 'loss' | 'other'
  winnerId: string
  /** Doluysa düello: ilçe bir rakipten alındı */
  loserId: string | null
  origin: [number, number]
  /** çarpışma anı (ms) */
  impact: number
  /** renk yayılmasının başladığı an (ms) */
  sweepAt: number
  total: number
}
const anims = ref<Anim[]>([])
const clock = ref(0)
let raf = 0
let prevOwners: Record<string, string | null> | null = null

function frame() {
  clock.value = performance.now()
  anims.value = anims.value.filter((a) => clock.value - a.start < a.total)
  raf = anims.value.length ? requestAnimationFrame(frame) : 0
}

/** Saldıran piyonun yola çıkacağı nokta: kendi en yakın ilçesi, yoksa haritanın altı. */
function originFor(winnerId: string, code: DistrictCode, cur: Record<string, string | null>): [number, number] {
  const [tx, ty] = DISTRICT_GEO[code].label
  let best: [number, number] | null = null
  let bestD = Infinity
  for (const c of codes) {
    if (c === code || cur[c] !== winnerId) continue
    const [x, y] = DISTRICT_GEO[c].label
    const d = Math.hypot(x - tx, y - ty)
    if (d < bestD) {
      bestD = d
      best = [x, y]
    }
  }
  return best ?? [tx, MAP_VIEW.height + 60]
}

watch(
  () => props.districts,
  (ds) => {
    const cur = Object.fromEntries(ds.map((d) => [d.code, d.owner_id])) as Record<string, string | null>
    if (prevOwners && !reduceMotion) {
      const now = performance.now()
      for (const code of codes) {
        const winnerId = cur[code]
        if (winnerId && winnerId !== prevOwners[code]) {
          const mine = props.meId
          const loserId = prevOwners[code] ?? null
          const duel = loserId !== null
          const impact = duel ? CHARGE_MS : 0
          const sweepAt = duel ? impact + CLASH_MS : 0
          anims.value = [
            ...anims.value.filter((a) => a.code !== code),
            {
              code,
              from: colorOf(loserId),
              to: colorOf(winnerId),
              start: now,
              tone: !mine ? 'other' : winnerId === mine ? 'gain' : 'loss',
              winnerId,
              loserId,
              origin: originFor(winnerId, code, cur),
              impact,
              sweepAt,
              total: sweepAt + SWEEP_MS + SETTLE_MS,
            },
          ]
        }
      }
      if (anims.value.length && !raf) {
        clock.value = now
        raf = requestAnimationFrame(frame)
      }
    }
    prevOwners = cur
  },
  { immediate: true },
)
onBeforeUnmount(() => cancelAnimationFrame(raf))

const animOf = (code: DistrictCode) => anims.value.find((a) => a.code === code)
const elapsed = (a: Anim) => Math.max(0, clock.value - a.start)
/** Çarpışmadan beri geçen süre (çarpışmadan önce negatif) */
const sinceImpact = (a: Anim) => elapsed(a) - a.impact
const sinceSweep = (a: Anim) => elapsed(a) - a.sweepAt
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (t: number) => t * t * (3 - 2 * t) // yumuşak: renk yavaş yavaş yayılır
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const backOut = (t: number) => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2)

function center(code: DistrictCode): [number, number] {
  return DISTRICT_GEO[code].label
}

/** Animasyondaki ilçeler en üstte çizilsin (büyürken komşuların önüne geçsin). */
const orderedCodes = computed(() => [...codes].sort((a, b) => Number(!!animOf(a)) - Number(!!animOf(b))))

function baseFill(code: DistrictCode) {
  const a = animOf(code)
  return a ? a.from : colorOf(byCode.value[code]?.owner_id)
}
const sweepRadius = (a: Anim) => smooth(clamp01(sinceSweep(a) / SWEEP_MS)) * 340
const flashOpacity = (a: Anim) => (sinceImpact(a) < 0 ? 0 : Math.max(0, 1 - sinceImpact(a) / 220) * 0.9)
function slamTransform(a: Anim) {
  const e = sinceImpact(a)
  if (e < 0) return undefined
  const t = e / 1000
  const sc = 1 + 0.09 * Math.exp(-t * 4.2) * Math.cos(t * 20)
  const r = 1.8 * Math.exp(-t * 5) * Math.sin(t * 38)
  const [cx, cy] = center(a.code)
  return `translate(${cx} ${cy}) scale(${sc.toFixed(4)}) rotate(${r.toFixed(3)}) translate(${-cx} ${-cy})`
}
function ring(a: Anim) {
  const p = clamp01(sinceImpact(a) / 1100)
  return { r: 14 + easeOut(p) * 105, opacity: sinceImpact(a) < 0 ? 0 : (1 - p) * 0.9, width: 8 * (1 - p) + 1 }
}
function particles(a: Anim) {
  const p = clamp01(sinceImpact(a) / 950)
  const [cx, cy] = center(a.code)
  return Array.from({ length: 12 }, (_, i) => {
    const ang = (i / 12) * Math.PI * 2 + 0.35
    const dist = easeOut(p) * (55 + (i % 3) * 22)
    return { x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist, r: 5.5 * (1 - p) + 1, o: sinceImpact(a) < 0 ? 0 : 1 - p }
  })
}
/** Normal fetihte piyon renk yayılırken zıplayarak düşer; düelloda galip piyon zaten yerindedir. */
function pawnTransform(a: Anim, x: number, y: number) {
  if (a.loserId) return undefined
  const sc = backOut(clamp01((elapsed(a) - POP_AT_MS) / 650))
  return `translate(${x} ${y}) scale(${Math.max(0.001, sc).toFixed(3)}) translate(${-x} ${-y})`
}
/** Haritada o an görünen piyon sahibi: düelloda çarpışmaya kadar yenilen oyuncu. */
function shownOwner(code: DistrictCode): PlayerInfo | undefined {
  const a = animOf(code)
  if (a?.loserId && sinceImpact(a) < 0) return playerById(a.loserId)
  return owner(code)
}

// --- düello: saldıran piyon koşar, çarpışınca yenilen piyon savrulur
const PW = 36
const PH = 48
const topLeft = ([x, y]: [number, number]) => [x - PW / 2, y - 50] as const
function charger(a: Anim) {
  const t = clamp01(elapsed(a) / a.impact)
  const [ox, oy] = topLeft(a.origin)
  const [tx, ty] = topLeft(center(a.code))
  const k = t * t * (3 - 2 * t)
  const hop = Math.abs(Math.sin(t * Math.PI * 4)) * 10 * (1 - t * 0.4) // koşarken zıplama
  const x = ox + (tx - ox) * k
  const y = oy + (ty - oy) * k - hop - Math.sin(t * Math.PI) * 14
  const lean = (tx - ox) >= 0 ? 12 : -12
  return { x, y, transform: `rotate(${(lean * Math.sin(t * Math.PI)).toFixed(1)} ${x + PW / 2} ${y + PH})` }
}
function knocked(a: Anim) {
  const e = sinceImpact(a)
  const p = clamp01(e / KNOCK_MS)
  const [tx, ty] = topLeft(center(a.code))
  const dx = center(a.code)[0] - a.origin[0]
  const dy = center(a.code)[1] - a.origin[1]
  const len = Math.hypot(dx, dy) || 1
  const push = easeOut(p) * 85
  const x = tx + (dx / len) * push
  const y = ty + (dy / len) * push - Math.sin(p * Math.PI) * 38
  const spin = (dx >= 0 ? 1 : -1) * p * 200
  return { x, y, opacity: 1 - smooth(clamp01((p - 0.25) / 0.75)), transform: `rotate(${spin.toFixed(1)} ${x + PW / 2} ${y + PH / 2})` }
}
function burst(a: Anim) {
  const p = clamp01(sinceImpact(a) / 520)
  const [cx, cy] = center(a.code)
  return Array.from({ length: 10 }, (_, i) => {
    const ang = (i / 10) * Math.PI * 2
    const r0 = 12 + easeOut(p) * 14
    const r1 = 24 + easeOut(p) * 36
    return { x1: cx + Math.cos(ang) * r0, y1: cy - 14 + Math.sin(ang) * r0, x2: cx + Math.cos(ang) * r1, y2: cy - 14 + Math.sin(ang) * r1, o: sinceImpact(a) < 0 ? 0 : 1 - p }
  })
}
const inCharge = (a: Anim) => !!a.loserId && elapsed(a) < a.impact
const inKnock = (a: Anim) => !!a.loserId && sinceImpact(a) >= 0 && sinceImpact(a) < KNOCK_MS

/** Tüm harita çarpışma anında sarsılır (kaybeden taraf için daha sert). */
const shake = computed(() => {
  let dx = 0
  let dy = 0
  for (const a of anims.value) {
    const e = sinceImpact(a)
    if (e < 0 || e > 800) continue
    const amp = (a.tone === 'loss' ? 9 : 6) * Math.exp(-e / 240)
    dx += amp * Math.sin(e / 17)
    dy += amp * 0.7 * Math.cos(e / 21)
  }
  return `translate(${dx.toFixed(2)} ${dy.toFixed(2)})`
})
const ringColor = (a: Anim) => (a.tone === 'gain' ? '#F4B942' : a.tone === 'loss' ? '#2b2d42' : a.to)
</script>

<template>
  <svg :viewBox="`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`" class="mx-auto h-auto max-h-[48dvh] w-full select-none" role="group" aria-label="İstanbul ilçe haritası">
    <rect :width="MAP_VIEW.width" :height="MAP_VIEW.height" rx="28" fill="var(--color-water)" />

    <!-- Arka plan: komşu ilçeler, yapılaşma, orman, tepe ve dereler (sembolik) -->
    <g class="bg" aria-hidden="true">
      <path v-for="l in BACKGROUND.land" :key="l.name" :d="l.d" class="bg-land" />
      <path v-if="BACKGROUND.lake" :d="BACKGROUND.lake" class="bg-lake" />
      <path v-for="r in BACKGROUND.rivers" :key="r.name" :d="r.d" class="bg-river" />
      <path :d="BACKGROUND.trees" class="bg-tree" />
      <path :d="BACKGROUND.houses" class="bg-house" />
      <g v-for="(h, i) in BACKGROUND.hills" :key="i" :transform="`translate(${h.x} ${h.y})`">
        <path d="M-15 8L-4-8L2 0L7-6L17 8Z" class="bg-hill" />
        <path d="M-4-8L-1-3L-4-4L-7-2Z M7-6L9-3L7-4L5-2Z" class="bg-snow" />
        <text v-if="h.name" y="19" text-anchor="middle" class="bg-name">{{ h.name }}</text>
      </g>
      <template v-for="l in BACKGROUND.land" :key="`n-${l.name}`">
        <text v-if="l.label" :x="l.label[0]" :y="l.label[1] + 4" text-anchor="middle" class="bg-name">{{ l.name }}</text>
      </template>
      <text v-for="r in BACKGROUND.rivers" :key="`rn-${r.name}`" :x="r.label[0] + 6" :y="r.label[1]" class="bg-river-name">{{ r.name }}</text>
      <text v-for="s in BACKGROUND.seas" :key="s.text" :x="s.at[0]" :y="s.at[1]" text-anchor="middle" class="sea">{{ s.text }}</text>
    </g>

    <defs>
      <clipPath v-for="a in anims" :id="`reveal-${a.code}`" :key="`c-${a.code}`">
        <circle :cx="center(a.code)[0]" :cy="center(a.code)[1]" :r="sweepRadius(a)" />
      </clipPath>
    </defs>

    <g :transform="shake">
      <g
        v-for="code in orderedCodes"
        :key="code"
        class="district"
        :class="{ selectable: isSelectable(code), dim: hasSelection && !isSelectable(code), chosen: selected === code }"
        :role="isSelectable(code) ? 'button' : 'img'"
        :tabindex="isSelectable(code) ? 0 : undefined"
        :aria-label="`${byCode[code]?.name}, ${owner(code)?.username ?? 'sahipsiz'}`"
        @click="pick(code)"
        @keydown.enter.prevent="pick(code)"
        @keydown.space.prevent="pick(code)"
      >
        <g :transform="animOf(code) ? slamTransform(animOf(code)!) : undefined">
          <path :d="DISTRICT_GEO[code].d" :fill="baseFill(code)" class="shape" />
          <template v-if="animOf(code)">
            <path :d="DISTRICT_GEO[code].d" :fill="animOf(code)!.to" class="shape-fill" :clip-path="`url(#reveal-${code})`" />
            <path :d="DISTRICT_GEO[code].d" fill="#fff" class="shape-fill" :opacity="flashOpacity(animOf(code)!)" />
          </template>
        </g>
      </g>

      <!-- Etiketler ve piyonlar üstte, tıklamayı engellemez -->
      <g v-for="code in orderedCodes" :key="`l-${code}`" class="overlay">
        <g v-if="shownOwner(code)" :transform="animOf(code) ? pawnTransform(animOf(code)!, DISTRICT_GEO[code].label[0], DISTRICT_GEO[code].label[1] - 2) : undefined">
          <PawnToken :avatar="shownOwner(code)!.avatar" :color="colors[shownOwner(code)!.id]" :x="DISTRICT_GEO[code].label[0] - 18" :y="DISTRICT_GEO[code].label[1] - 50" :width="36" :height="48" />
        </g>
        <text :x="DISTRICT_GEO[code].label[0]" :y="DISTRICT_GEO[code].label[1] + (shownOwner(code) ? 16 : 6)" text-anchor="middle" class="label">{{ byCode[code]?.name }}</text>
        <g v-if="byCode[code]?.fortified" :transform="`translate(${DISTRICT_GEO[code].label[0] + 14} ${DISTRICT_GEO[code].label[1] - 50})`">
          <path d="M0 0h14v9q0 6-7 9q-7-3-7-9z" fill="#F4B942" stroke="#2b2d42" stroke-width="1.6" />
        </g>
        <g v-if="byCode[code]?.locked_until_turn && byCode[code]!.locked_until_turn! >= (turnCount ?? 0) + 1" :transform="`translate(${DISTRICT_GEO[code].label[0] - 28} ${DISTRICT_GEO[code].label[1] - 50})`">
          <rect x="0" y="6" width="14" height="10" rx="2" fill="#8D99AE" stroke="#2b2d42" stroke-width="1.6" />
          <path d="M3 6V4a4 4 0 0 1 8 0v2" fill="none" stroke="#2b2d42" stroke-width="1.6" />
        </g>
      </g>

      <!-- Düello: saldıran piyon koşar, çarpışınca yenilen piyon savrulur -->
      <template v-for="a in anims" :key="`duel-${a.code}`">
        <g v-if="inCharge(a) && playerById(a.winnerId)" class="overlay" :transform="charger(a).transform">
          <PawnToken :avatar="playerById(a.winnerId)!.avatar" :color="colors[a.winnerId]" :x="charger(a).x" :y="charger(a).y" :width="36" :height="48" />
        </g>
        <g v-if="inKnock(a) && playerById(a.loserId)" class="overlay" :transform="knocked(a).transform" :opacity="knocked(a).opacity">
          <PawnToken :avatar="playerById(a.loserId)!.avatar" :color="colors[a.loserId!]" :x="knocked(a).x" :y="knocked(a).y" :width="36" :height="48" />
        </g>
        <g v-if="a.loserId" class="overlay">
          <line v-for="(l, i) in burst(a)" :key="i" :x1="l.x1" :y1="l.y1" :x2="l.x2" :y2="l.y2" stroke="#F4B942" stroke-width="3.5" stroke-linecap="round" :opacity="l.o" />
        </g>
      </template>

      <!-- Şok dalgası ve parçacıklar -->
      <g v-for="a in anims" :key="`fx-${a.code}`" class="overlay">
        <circle :cx="center(a.code)[0]" :cy="center(a.code)[1]" :r="ring(a).r" fill="none" :stroke="ringColor(a)" :stroke-width="ring(a).width" :opacity="ring(a).opacity" />
        <circle v-for="(p, i) in particles(a)" :key="i" :cx="p.x" :cy="p.y" :r="p.r" :fill="a.tone === 'gain' ? '#F4B942' : a.to" stroke="#2b2d42" stroke-width="1" :opacity="p.o" />
      </g>
    </g>

    <text :x="MAP_VIEW.width - 10" :y="MAP_VIEW.height - 8" text-anchor="end" class="attrib">© OpenStreetMap contributors</text>
  </svg>
</template>

<style scoped>
.sea {
  font-size: 13px;
  font-weight: 700;
  fill: var(--color-ink-soft);
  opacity: 0.6;
  letter-spacing: 0.06em;
}
.bg-land {
  fill: #ece7df;
  stroke: #d9d2c7;
  stroke-width: 1.2;
  stroke-linejoin: round;
}
.bg-lake {
  fill: var(--color-water);
  stroke: #bcd5e3;
  stroke-width: 1;
}
.bg-river {
  fill: none;
  stroke: #bcd5e3;
  stroke-width: 2.6;
  stroke-linecap: round;
}
.bg-river-name {
  font-size: 7.5px;
  font-style: italic;
  fill: #6f93aa;
}
.bg-tree {
  fill: #b9d3b0;
}
.bg-house {
  fill: #cfc6ba;
}
.bg-hill {
  fill: #c9b99f;
  stroke: #b3a283;
  stroke-width: 1;
  stroke-linejoin: round;
}
.bg-snow {
  fill: #fff;
  opacity: 0.8;
}
.bg-name {
  font-size: 10px;
  font-weight: 700;
  fill: #9a9288;
  letter-spacing: 0.02em;
  paint-order: stroke;
  stroke: #ece7df;
  stroke-width: 2.5px;
}
.attrib {
  font-size: 8px;
  fill: var(--color-ink-soft);
  opacity: 0.55;
}
.district {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.18s ease, opacity 0.2s ease;
}
.shape,
.shape-fill {
  stroke: var(--color-cream);
  stroke-width: 2.5;
  stroke-linejoin: round;
}
.shape-fill {
  stroke: none;
}
.overlay {
  pointer-events: none;
}
.label {
  font-size: 19px;
  font-weight: 800;
  fill: var(--color-ink);
  paint-order: stroke;
  stroke: rgb(255 255 255 / 0.75);
  stroke-width: 4px;
  stroke-linejoin: round;
}
.district.dim {
  opacity: 0.55;
}
.district.selectable {
  cursor: pointer;
}
.district.selectable .shape {
  stroke: var(--color-ink);
  stroke-width: 2.5;
  stroke-dasharray: 6 4;
  animation: march 1.2s linear infinite;
}
.district.selectable:hover,
.district.selectable:focus-visible {
  transform: scale(1.025);
  outline: none;
}
.district.chosen {
  transform: scale(1.03);
}
.district.chosen .shape {
  stroke: var(--color-ink);
  stroke-width: 3.5;
  stroke-dasharray: none;
  animation: none;
}
@keyframes march {
  to {
    stroke-dashoffset: -20;
  }
}
</style>
