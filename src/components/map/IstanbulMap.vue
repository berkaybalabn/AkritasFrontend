<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { DistrictCode, DistrictInfo, PlayerInfo } from '@/types/api'
import PawnToken from '@/components/ui/PawnToken.vue'
import { BACKGROUND, DISTRICT_GEO, MAP_VIEW } from './geoData'

const props = defineProps<{
  districts: DistrictInfo[]
  players: PlayerInfo[]
  /** Şu an tıklanabilir ilçeler */
  selectable?: DistrictCode[]
  selected?: DistrictCode | null
  /** Bakan oyuncu: fetih/kayıp animasyonlarının tonunu belirler */
  meId?: string
}>()
const emit = defineEmits<{ select: [code: DistrictCode] }>()

const codes = Object.keys(DISTRICT_GEO) as DistrictCode[]
const byCode = computed(() => Object.fromEntries(props.districts.map((d) => [d.code, d])) as Record<DistrictCode, DistrictInfo>)

const FREE = 'var(--color-free)'
function colorOf(ownerId: string | null | undefined): string {
  const p = ownerId ? props.players.find((x) => x.id === ownerId) : undefined
  return p ? (p.slot === 1 ? 'var(--color-p1)' : 'var(--color-p2)') : FREE
}
function owner(code: DistrictCode): PlayerInfo | undefined {
  const id = byCode.value[code]?.owner_id
  return id ? props.players.find((p) => p.id === id) : undefined
}

const isSelectable = (code: DistrictCode) => props.selectable?.includes(code) ?? false
const hasSelection = computed(() => (props.selectable?.length ?? 0) > 0)
function pick(code: DistrictCode) {
  if (isSelectable(code)) emit('select', code)
}

// ------------------------------------------------------------------ fetih animasyonu
const SWEEP_MS = 1700 // renk, ilçenin merkezinden dışa doğru yavaşça yayılır
const TOTAL_MS = 1900
const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

interface Anim {
  code: DistrictCode
  from: string
  to: string
  start: number
  tone: 'gain' | 'loss' | 'other'
}
const anims = ref<Anim[]>([])
const clock = ref(0)
let raf = 0
let prevOwners: Record<string, string | null> | null = null

function frame() {
  clock.value = performance.now()
  anims.value = anims.value.filter((a) => clock.value - a.start < TOTAL_MS)
  raf = anims.value.length ? requestAnimationFrame(frame) : 0
}

watch(
  () => props.districts,
  (ds) => {
    const cur = Object.fromEntries(ds.map((d) => [d.code, d.owner_id])) as Record<string, string | null>
    if (prevOwners && !reduceMotion) {
      const now = performance.now()
      for (const code of codes) {
        if (cur[code] && cur[code] !== prevOwners[code]) {
          const mine = props.meId
          anims.value = [
            ...anims.value.filter((a) => a.code !== code),
            {
              code,
              from: colorOf(prevOwners[code]),
              to: colorOf(cur[code]),
              start: now,
              tone: !mine ? 'other' : cur[code] === mine ? 'gain' : 'loss',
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
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
const easeInOut = (t: number) => t * t * (3 - 2 * t) // yumuşak: renk yavaş yavaş yayılır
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
const sweepRadius = (a: Anim) => easeInOut(clamp01(elapsed(a) / SWEEP_MS)) * 340
const flashOpacity = (a: Anim) => Math.max(0, 1 - elapsed(a) / 220) * 0.9
function slamTransform(a: Anim) {
  const t = elapsed(a) / 1000
  const s = 1 + 0.09 * Math.exp(-t * 4.2) * Math.cos(t * 20)
  const r = 1.8 * Math.exp(-t * 5) * Math.sin(t * 38)
  const [cx, cy] = center(a.code)
  return `translate(${cx} ${cy}) scale(${s.toFixed(4)}) rotate(${r.toFixed(3)}) translate(${-cx} ${-cy})`
}
function ring(a: Anim) {
  const p = clamp01(elapsed(a) / 1100)
  return { r: 14 + easeOut(p) * 105, opacity: (1 - p) * 0.9, width: 8 * (1 - p) + 1 }
}
function particles(a: Anim) {
  const p = clamp01(elapsed(a) / 950)
  const [cx, cy] = center(a.code)
  return Array.from({ length: 12 }, (_, i) => {
    const ang = (i / 12) * Math.PI * 2 + 0.35
    const dist = easeOut(p) * (55 + (i % 3) * 22)
    return { x: cx + Math.cos(ang) * dist, y: cy + Math.sin(ang) * dist, r: 5.5 * (1 - p) + 1, o: 1 - p }
  })
}
function pawnTransform(a: Anim, x: number, y: number) {
  const s = backOut(clamp01((elapsed(a) - 900) / 650))
  return `translate(${x} ${y}) scale(${Math.max(0.001, s).toFixed(3)}) translate(${-x} ${-y})`
}
/** Tüm harita, fetih anında sarsılır (kaybeden taraf için daha sert). */
const shake = computed(() => {
  let dx = 0
  let dy = 0
  for (const a of anims.value) {
    const e = elapsed(a)
    if (e > 800) continue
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
        <g v-if="owner(code)" :transform="animOf(code) ? pawnTransform(animOf(code)!, DISTRICT_GEO[code].label[0], DISTRICT_GEO[code].label[1] - 2) : undefined">
          <PawnToken :avatar="owner(code)!.avatar" :slot-no="owner(code)!.slot" :x="DISTRICT_GEO[code].label[0] - 18" :y="DISTRICT_GEO[code].label[1] - 50" :width="36" :height="48" />
        </g>
        <text :x="DISTRICT_GEO[code].label[0]" :y="DISTRICT_GEO[code].label[1] + (owner(code) ? 16 : 6)" text-anchor="middle" class="label">{{ byCode[code]?.name }}</text>
      </g>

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
