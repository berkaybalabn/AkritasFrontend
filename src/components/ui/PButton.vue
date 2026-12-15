<script setup lang="ts">
withDefaults(
  defineProps<{ variant?: 'primary' | 'secondary' | 'ghost' | 'p1' | 'p2'; block?: boolean; loading?: boolean }>(),
  { variant: 'primary' },
)
</script>

<template>
  <button
    class="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-extrabold transition disabled:opacity-50"
    :class="[
      block ? 'w-full' : '',
      {
        primary: 'chunky border-2 border-ink bg-grape text-white hover:brightness-110',
        secondary: 'chunky border-2 border-ink bg-surface text-ink hover:bg-sun/30',
        ghost: 'text-ink-soft hover:bg-ink/5',
        p1: 'chunky border-2 border-ink bg-p1 text-ink hover:brightness-105',
        p2: 'chunky border-2 border-ink bg-p2 text-ink hover:brightness-105',
      }[variant],
    ]"
    :disabled="loading"
  >
    <slot />
  </button>
</template>
