<script setup lang="ts">
withDefaults(
  defineProps<{ variant?: 'primary' | 'secondary' | 'ghost' | 'p1' | 'p2'; block?: boolean; loading?: boolean }>(),
  { variant: 'primary' },
)
</script>

<template>
  <button
    class="inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-base font-extrabold transition active:translate-y-px disabled:opacity-50"
    :class="[
      block ? 'w-full' : '',
      {
        primary: 'bg-ink text-cream shadow-soft hover:bg-ink/90',
        secondary: 'border-2 border-line bg-surface text-ink hover:border-ink/30',
        ghost: 'text-ink-soft hover:bg-ink/5',
        p1: 'bg-p1 text-ink shadow-soft hover:brightness-95',
        p2: 'bg-p2 text-ink shadow-soft hover:brightness-95',
      }[variant],
    ]"
    :disabled="loading"
  >
    <slot />
  </button>
</template>
