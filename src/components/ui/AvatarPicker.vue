<script setup lang="ts">
import { AVATARS } from '@/data/avatars'
import PawnToken from './PawnToken.vue'

defineProps<{ modelValue: string; slotNo?: 1 | 2 }>()
const emit = defineEmits<{ 'update:modelValue': [string] }>()
</script>

<template>
  <div class="grid grid-cols-4 gap-2" role="radiogroup" aria-label="Piyon karakteri">
    <button
      v-for="a in AVATARS"
      :key="a.key"
      type="button"
      role="radio"
      :aria-checked="modelValue === a.key"
      :title="a.about"
      class="flex flex-col items-center gap-1 rounded-2xl border-2 px-0.5 pb-2 pt-2 transition active:scale-95"
      :class="modelValue === a.key ? 'border-ink bg-surface shadow-soft' : 'border-transparent bg-cream hover:border-line'"
      @click="emit('update:modelValue', a.key)"
    >
      <PawnToken :avatar="a.key" :slot-no="slotNo ?? 1" class="h-[4.5rem] w-[3.4rem]" />
      <span class="text-center text-[10.5px] font-extrabold leading-tight">{{ a.label }}</span>
    </button>
  </div>
</template>
