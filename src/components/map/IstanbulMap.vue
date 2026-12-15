<script setup lang="ts">
import { computed } from 'vue'
import type { DistrictCode, DistrictInfo, PlayerInfo } from '@/types/api'
import { DISTRICT_ORDER, MAP_VIEWBOX, SHAPES, roundedPath } from './geometry'

const props = defineProps<{
  districts: DistrictInfo[]
  players: PlayerInfo[]
  /** Şu an tıklanabilir ilçeler */
  selectable?: DistrictCode[]
  selected?: DistrictCode | null
}>()
const emit = defineEmits<{ select: [code: DistrictCode] }>()

const paths = Object.fromEntries(DISTRICT_ORDER.map((c) => [c, roundedPath(SHAPES[c].points)])) as Record<DistrictCode, string>

const byCode = computed(() => Object.fromEntries(props.districts.map((d) => [d.code, d])) as Record<DistrictCode, DistrictInfo>)

function ownerSlot(code: DistrictCode): 0 | 1 | 2 {
  const owner = byCode.value[code]?.owner_id
  return (props.players.find((p) => p.id === owner)?.slot ?? 0) as 0 | 1 | 2
}
function ownerName(code: DistrictCode) {
  const owner = byCode.value[code]?.owner_id
  return props.players.find((p) => p.id === owner)?.username ?? 'sahipsiz'
}
const fill = (code: DistrictCode) => ['var(--color-free)', 'var(--color-p1)', 'var(--color-p2)'][ownerSlot(code)]
const isSelectable = (code: DistrictCode) => props.selectable?.includes(code) ?? false
const hasSelection = computed(() => (props.selectable?.length ?? 0) > 0)

function pick(code: DistrictCode) {
  if (isSelectable(code)) emit('select', code)
}
</script>

<template>
  <svg
    :viewBox="`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`"
    class="mx-auto h-auto max-h-[48dvh] w-full select-none"
    role="group"
    aria-label="İstanbul ilçe haritası"
  >
    <rect width="440" height="400" rx="28" fill="var(--color-water)" />
    <!-- Boğaz'ı vurgulayan yumuşak şerit -->
    <path d="M236 0 C246 60 242 120 250 200 C256 240 252 300 262 400 L240 400 C232 300 238 240 226 200 C218 120 226 60 216 0 Z" fill="#cfe3ee" opacity="0.7" />
    <text x="410" y="22" text-anchor="end" class="fill-ink-soft" font-size="11" font-weight="700" opacity="0.7">Karadeniz</text>
    <text x="200" y="392" text-anchor="middle" class="fill-ink-soft" font-size="11" font-weight="700" opacity="0.7">Marmara Denizi</text>
    <text x="244" y="226" text-anchor="middle" class="fill-ink-soft" font-size="9" font-weight="700" opacity="0.7" transform="rotate(-90 244 226)">Boğaz</text>

    <g
      v-for="code in DISTRICT_ORDER"
      :key="code"
      class="district"
      :class="{ selectable: isSelectable(code), dim: hasSelection && !isSelectable(code), chosen: selected === code }"
      :role="isSelectable(code) ? 'button' : 'img'"
      :tabindex="isSelectable(code) ? 0 : undefined"
      :aria-label="`${byCode[code]?.name}, ${ownerName(code)}`"
      @click="pick(code)"
      @keydown.enter.prevent="pick(code)"
      @keydown.space.prevent="pick(code)"
    >
      <path :d="paths[code]" :fill="fill(code)" class="shape" />
      <text :x="SHAPES[code].label[0]" :y="SHAPES[code].label[1]" text-anchor="middle" class="label">{{ byCode[code]?.name }}</text>
      <text :x="SHAPES[code].label[0]" :y="SHAPES[code].label[1] + 15" text-anchor="middle" class="owner">{{ ownerSlot(code) ? ownerName(code) : '' }}</text>
    </g>
  </svg>
</template>

<style scoped>
.district {
  transform-box: fill-box;
  transform-origin: center;
  transition: transform 0.18s ease, opacity 0.2s ease;
}
.shape {
  stroke: var(--color-cream);
  stroke-width: 4;
  stroke-linejoin: round;
  transition: fill 0.6s ease, stroke 0.2s ease;
}
.label {
  font-size: 13px;
  font-weight: 800;
  fill: var(--color-ink);
  pointer-events: none;
}
.owner {
  font-size: 10px;
  font-weight: 700;
  fill: var(--color-ink);
  opacity: 0.65;
  pointer-events: none;
}
.district.dim {
  opacity: 0.55;
}
.district.selectable {
  cursor: pointer;
}
.district.selectable .shape {
  stroke: var(--color-ink);
  stroke-width: 3;
  stroke-dasharray: 7 5;
  animation: march 1.2s linear infinite;
}
.district.selectable:hover,
.district.selectable:focus-visible {
  transform: scale(1.04);
  outline: none;
}
.district.chosen {
  transform: scale(1.05);
}
.district.chosen .shape {
  stroke: var(--color-ink);
  stroke-width: 4;
  stroke-dasharray: none;
  animation: none;
}
@keyframes march {
  to {
    stroke-dashoffset: -24;
  }
}
</style>
