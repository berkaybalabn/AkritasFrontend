<script setup lang="ts">
import type { PlayerInfo } from '@/types/api'

defineProps<{ player: PlayerInfo; active: boolean; isYou: boolean }>()
</script>

<template>
  <div
    class="flex min-w-0 flex-1 items-center gap-2 rounded-2xl border-2 px-3 py-2 transition"
    :class="active ? 'border-ink bg-surface shadow-soft' : 'border-transparent bg-surface/60'"
  >
    <span class="grid size-9 shrink-0 place-items-center rounded-xl text-lg font-black text-ink" :style="{ background: player.slot === 1 ? 'var(--color-p1)' : 'var(--color-p2)' }">
      {{ player.district_count }}
    </span>
    <span class="min-w-0 leading-tight">
      <span class="block truncate text-sm font-extrabold">{{ player.username }}</span>
      <span class="block text-xs font-semibold text-ink-soft">{{ isYou ? 'Sen' : player.is_bot ? 'Bilgisayar' : 'Rakip' }}{{ active ? ' · sırada' : '' }}</span>
    </span>
  </div>
</template>
