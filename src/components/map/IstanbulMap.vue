<script setup lang="ts">
import { computed } from 'vue'
import type { DistrictCode, DistrictInfo, PlayerInfo } from '@/types/api'
import PawnToken from '@/components/ui/PawnToken.vue'
import { DISTRICT_GEO, MAP_VIEW } from './geoData'

const props = defineProps<{
  districts: DistrictInfo[]
  players: PlayerInfo[]
  /** Şu an tıklanabilir ilçeler */
  selectable?: DistrictCode[]
  selected?: DistrictCode | null
}>()
const emit = defineEmits<{ select: [code: DistrictCode] }>()

const codes = Object.keys(DISTRICT_GEO) as DistrictCode[]
const byCode = computed(() => Object.fromEntries(props.districts.map((d) => [d.code, d])) as Record<DistrictCode, DistrictInfo>)

function owner(code: DistrictCode): PlayerInfo | undefined {
  const id = byCode.value[code]?.owner_id
  return id ? props.players.find((p) => p.id === id) : undefined
}
const fill = (code: DistrictCode) => {
  const o = owner(code)
  return o ? (o.slot === 1 ? 'var(--color-p1)' : 'var(--color-p2)') : 'var(--color-free)'
}
const isSelectable = (code: DistrictCode) => props.selectable?.includes(code) ?? false
const hasSelection = computed(() => (props.selectable?.length ?? 0) > 0)

function pick(code: DistrictCode) {
  if (isSelectable(code)) emit('select', code)
}
</script>

<template>
  <svg :viewBox="`0 0 ${MAP_VIEW.width} ${MAP_VIEW.height}`" class="mx-auto h-auto max-h-[48dvh] w-full select-none" role="group" aria-label="İstanbul ilçe haritası">
    <rect :width="MAP_VIEW.width" :height="MAP_VIEW.height" rx="28" fill="var(--color-water)" />

    <text x="315" y="26" text-anchor="middle" class="sea">Karadeniz</text>
    <text x="150" y="410" text-anchor="middle" class="sea">Marmara Denizi</text>

    <g
      v-for="code in codes"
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
      <path :d="DISTRICT_GEO[code].d" :fill="fill(code)" class="shape" />
    </g>

    <!-- Etiketler ve piyonlar üstte, tıklamayı engellemez -->
    <g v-for="code in codes" :key="`l-${code}`" class="overlay">
      <PawnToken
        v-if="owner(code)"
        :avatar="owner(code)!.avatar"
        :slot-no="owner(code)!.slot"
        :x="DISTRICT_GEO[code].label[0] - 17"
        :y="DISTRICT_GEO[code].label[1] - 46"
        :width="34"
        :height="44"
      />
      <text :x="DISTRICT_GEO[code].label[0]" :y="DISTRICT_GEO[code].label[1] + (owner(code) ? 16 : 6)" text-anchor="middle" class="label">{{ byCode[code]?.name }}</text>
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
.shape {
  stroke: var(--color-cream);
  stroke-width: 2.5;
  stroke-linejoin: round;
  transition: fill 0.6s ease, stroke 0.2s ease;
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
