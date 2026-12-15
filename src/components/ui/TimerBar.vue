<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ remaining: number; total: number }>()
const ratio = computed(() => Math.max(0, Math.min(1, props.remaining / props.total)))
const urgent = computed(() => props.remaining <= 5)
</script>

<template>
  <div class="h-4 w-full overflow-hidden rounded-full border-2 border-ink/80 bg-white" role="progressbar" :aria-valuenow="Math.ceil(remaining)" aria-valuemin="0" :aria-valuemax="total">
    <div
      class="h-full rounded-full transition-[width] duration-150 ease-linear"
      :class="urgent ? 'bar-urgent' : 'bar-ok'"
      :style="{ width: `${ratio * 100}%` }"
    />
  </div>
</template>

<style scoped>
.bar-ok {
  background: linear-gradient(90deg, #2ed8e0, #6c4cff, #ff5ca8, #2ed8e0);
  background-size: 200% 100%;
  animation: shine 2.4s linear infinite;
}
.bar-urgent {
  background: repeating-linear-gradient(45deg, #ff4d6d, #ff4d6d 10px, #ff8a5c 10px, #ff8a5c 20px);
}
</style>
