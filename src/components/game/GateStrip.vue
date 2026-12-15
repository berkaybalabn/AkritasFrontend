<script setup lang="ts">
import type { GateCode, GateInfo } from '@/types/api'

/** Başkent Kuşatması: savunanın 5 sur kapısı. Yıkılan kapı kırılma animasyonuyla kararır. */
defineProps<{ gates: GateInfo[]; defenderName: string; pickable?: boolean; next?: GateCode | null }>()
const emit = defineEmits<{ pick: [GateCode] }>()
</script>

<template>
  <section class="rounded-card bg-surface p-3 shadow-soft" aria-label="Sur kapıları">
    <p class="mb-2 text-center text-[11px] font-extrabold uppercase tracking-wider text-ink-soft">{{ defenderName }} · Başkent sur kapıları</p>
    <div class="grid grid-cols-5 gap-1.5">
      <button
        v-for="g in gates"
        :key="g.code"
        type="button"
        class="gate relative flex flex-col items-center rounded-xl border-2 px-1 pb-1.5 pt-2 text-center transition"
        :class="[g.is_breached ? 'breached border-line bg-line/60' : 'border-ink/70 bg-[#FFE082]', next === g.code && !g.is_breached ? 'ring-4 ring-p1/60' : '']"
        :disabled="!pickable || g.is_breached"
        :aria-label="`${g.name}${g.is_breached ? ', yıkıldı' : ''}`"
        @click="emit('pick', g.code)"
      >
        <svg viewBox="0 0 40 40" class="size-8" aria-hidden="true">
          <path d="M5 36V16q0-10 15-10t15 10v20z" :fill="g.is_breached ? '#CFD8DC' : '#c28a3b'" stroke="#2b2d42" stroke-width="2" />
          <path d="M14 36V24q0-6 6-6t6 6v12z" fill="#2b2d42" />
          <template v-if="g.is_breached">
            <path d="M8 14 L18 24 L12 36 M30 10 L24 22 L32 30" fill="none" stroke="#2b2d42" stroke-width="2" stroke-linecap="round" />
          </template>
        </svg>
        <span class="mt-1 text-[9.5px] font-extrabold leading-tight">{{ g.name.replace(' Kapısı', '').replace(' (Son Kale)', '') }}</span>
      </button>
    </div>
  </section>
</template>

<style scoped>
.gate.breached {
  animation: crumble 0.7s ease-out;
  opacity: 0.75;
}
@keyframes crumble {
  0% {
    transform: scale(1.18) rotate(-4deg);
  }
  35% {
    transform: scale(0.94) rotate(3deg);
  }
  60% {
    transform: translateX(-2px);
  }
  100% {
    transform: none;
  }
}
</style>
