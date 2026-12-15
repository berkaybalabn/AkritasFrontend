<script setup lang="ts">
import type { PlayerInfo } from '@/types/api'
import PawnToken from './PawnToken.vue'

defineProps<{ player: PlayerInfo; active: boolean; isYou: boolean }>()
</script>

<template>
  <div
    class="flex min-w-0 flex-1 items-center gap-1.5 rounded-2xl border-2 px-2 py-1.5 transition sm:gap-2 sm:px-3 sm:py-2"
    :class="active ? 'border-ink bg-surface shadow-soft' : 'border-transparent bg-surface/60'"
  >
    <PawnToken :avatar="player.avatar" :slot-no="player.slot" class="h-10 w-[30px] shrink-0 sm:h-11 sm:w-[33px]" />
    <span class="min-w-0 flex-1 leading-tight">
      <span class="block truncate text-sm font-extrabold">{{ player.username }}</span>
      <span class="block truncate text-[11px] font-semibold text-ink-soft sm:text-xs">{{ active ? 'Sırada' : isYou ? 'Sen' : player.is_bot ? 'Bilgisayar' : 'Rakip' }}</span>
    </span>
    <span class="grid size-7 shrink-0 sm:size-8 place-items-center rounded-xl text-lg font-black" :style="{ background: player.slot === 1 ? 'var(--color-p1)' : 'var(--color-p2)' }" :aria-label="`${player.district_count} ilçe`">
      {{ player.district_count }}
    </span>
  </div>
</template>
