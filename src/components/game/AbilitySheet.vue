<script setup lang="ts">
import { computed, ref } from 'vue'
import type { AbilityPayload, AbilityView, Category, DistrictCode, DistrictInfo } from '@/types/api'
import { CATEGORY_META } from '@/components/ui/categories'

const props = defineProps<{ ability: AbilityView; districts: DistrictInfo[]; meId: string; busy: boolean }>()
const emit = defineEmits<{ close: []; activate: [AbilityPayload] }>()

const district = ref<DistrictCode | null>(null)
const category = ref<Category | null>(null)
const mine = computed(() => props.districts.filter((d) => d.owner_id === props.meId && !d.fortified))
const ready = computed(() => (props.ability.needs === 'own_district' ? !!district.value : props.ability.needs === 'category' ? !!category.value : true))

function confirm() {
  if (!ready.value || props.busy) return
  emit('activate', {
    ...(district.value ? { target_district_code: district.value } : {}),
    ...(category.value ? { chosen_category: category.value } : {}),
  })
}
</script>

<template>
  <div class="fixed inset-0 z-40 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-4" role="dialog" aria-modal="true" :aria-label="ability.name" @click.self="emit('close')">
    <div class="w-full max-w-lg rounded-t-[1.75rem] bg-surface p-5 shadow-soft sm:rounded-[1.75rem]">
      <p class="text-xs font-extrabold uppercase tracking-wider text-ink-soft">Piyon yeteneği · maçta 1 kez</p>
      <h2 class="mt-1 text-2xl font-black">{{ ability.name }}</h2>
      <p class="mt-2 font-semibold text-ink-soft">{{ ability.description }}</p>

      <div v-if="ability.needs === 'own_district'" class="mt-4">
        <p class="mb-2 text-sm font-extrabold">Tahkim edilecek ilçen</p>
        <div class="flex flex-wrap gap-2">
          <button v-for="d in mine" :key="d.code" class="rounded-xl border-2 px-3 py-2 text-sm font-extrabold" :class="district === d.code ? 'border-ink bg-ink text-cream' : 'border-line bg-cream'" @click="district = d.code">{{ d.name }}</button>
        </div>
      </div>
      <div v-if="ability.needs === 'category'" class="mt-4">
        <p class="mb-2 text-sm font-extrabold">Sıradaki sorunun kategorisi</p>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="(m, key) in CATEGORY_META"
            :key="key"
            class="rounded-xl border-2 px-3 py-2 text-sm font-extrabold"
            :class="category === key ? 'border-ink' : 'border-transparent'"
            :style="{ background: m.color }"
            @click="category = key as Category"
          >
            {{ m.label }}
          </button>
        </div>
      </div>

      <div class="mt-5 grid grid-cols-2 gap-3">
        <button class="min-h-12 rounded-2xl bg-cream font-extrabold" @click="emit('close')">Vazgeç</button>
        <button class="min-h-12 rounded-2xl bg-ink font-extrabold text-cream disabled:opacity-40" :disabled="!ready || busy" @click="confirm">Kullan</button>
      </div>
    </div>
  </div>
</template>
