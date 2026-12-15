<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ remaining: number; total: number }>()
const ratio = computed(() => Math.max(0, Math.min(1, props.remaining / props.total)))
const urgent = computed(() => props.remaining <= 5)
</script>

<template>
  <div class="h-3 w-full overflow-hidden rounded-full bg-ink/10" role="progressbar" :aria-valuenow="Math.ceil(remaining)" aria-valuemin="0" :aria-valuemax="total">
    <div
      class="h-full rounded-full transition-[width,background-color] duration-150 ease-linear"
      :class="urgent ? 'bg-p1' : 'bg-p2'"
      :style="{ width: `${ratio * 100}%` }"
    />
  </div>
</template>
