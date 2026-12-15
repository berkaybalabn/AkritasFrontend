<script setup lang="ts">
import { computed } from 'vue'
import { avatarOf } from '@/data/avatars'

// Hem HTML içinde hem harita SVG'sinin içinde kullanılabilen piyon. `x/y/width/height` verilirse iç içe svg olarak konumlanır.
const props = defineProps<{ avatar: string; slotNo: 1 | 2 }>()
const emoji = computed(() => avatarOf(props.avatar).emoji)
const body = computed(() => (props.slotNo === 1 ? 'var(--color-p1)' : 'var(--color-p2)'))
</script>

<template>
  <svg viewBox="0 0 40 52" role="img" :aria-label="avatarOf(avatar).label" overflow="visible">
    <ellipse cx="20" cy="47" rx="15" ry="4.5" fill="var(--color-ink)" opacity="0.25" />
    <path d="M11 45 C13 36 15 31 17 27 L23 27 C25 31 27 36 29 45 Z" :fill="body" stroke="var(--color-ink)" stroke-width="1.8" stroke-linejoin="round" />
    <ellipse cx="20" cy="27" rx="9.5" ry="3" :fill="body" stroke="var(--color-ink)" stroke-width="1.8" />
    <circle cx="20" cy="15" r="13" fill="#fff" stroke="var(--color-ink)" stroke-width="1.8" />
    <text x="20" y="15" text-anchor="middle" dominant-baseline="central" font-size="16">{{ emoji }}</text>
  </svg>
</template>
