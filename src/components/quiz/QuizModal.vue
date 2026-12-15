<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { ActiveTurn, Answer } from '@/types/api'
import TimerBar from '@/components/ui/TimerBar.vue'
import PButton from '@/components/ui/PButton.vue'
import { CATEGORY_META } from '@/components/ui/categories'

const props = defineProps<{
  turn: ActiveTurn
  remaining: number
  busy: boolean
  /** "Sen saldırıyorsun" / "Savunuyorsun" gibi bağlam metni */
  context: string
}>()
const emit = defineEmits<{ answer: [Answer] }>()

const q = computed(() => props.turn.question)
const meta = computed(() => CATEGORY_META[q.value.category])
const picked = ref<number | null>(null)
const numeric = ref('')

watch(() => props.turn.id, () => {
  picked.value = null
  numeric.value = ''
})

const parsed = computed(() => {
  const n = Number(numeric.value.trim().replace(',', '.'))
  return numeric.value.trim() !== '' && Number.isFinite(n) ? n : null
})
const locked = computed(() => props.busy || props.turn.you_answered)

function choose(i: number) {
  if (locked.value) return
  picked.value = i
  emit('answer', { option_index: i })
}
function submitNumeric() {
  if (locked.value || parsed.value === null) return
  emit('answer', { numeric_value: parsed.value })
}
const letters = ['A', 'B', 'C', 'D']
</script>

<template>
  <div class="fixed inset-0 z-30 flex items-end justify-center bg-ink/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Soru">
    <div class="w-full max-w-lg rounded-t-[1.75rem] bg-surface p-5 shadow-soft sm:rounded-[1.75rem]">
      <div class="mb-3 flex items-center justify-between gap-3">
        <span class="rounded-full px-3 py-1 text-xs font-extrabold text-ink" :style="{ background: meta.color }">{{ meta.label }}</span>
        <span class="text-xs font-bold text-ink-soft">{{ context }}</span>
        <span class="w-9 text-right text-lg font-black tabular-nums" :class="remaining <= 5 ? 'text-p1' : ''">{{ Math.min(15, Math.ceil(remaining)) }}</span>
      </div>
      <TimerBar :remaining="remaining" :total="15" />

      <h2 class="mt-5 text-xl font-extrabold leading-snug">{{ q.prompt }}</h2>

      <div v-if="q.type === 'multiple_choice'" class="mt-5 grid gap-2.5">
        <button
          v-for="(opt, i) in q.options"
          :key="i"
          class="flex min-h-13 items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-bold transition active:translate-y-px disabled:opacity-60"
          :class="picked === i ? 'border-ink bg-ink text-cream' : 'border-line bg-cream hover:border-ink/40'"
          :disabled="locked"
          @click="choose(i)"
        >
          <span class="grid size-7 shrink-0 place-items-center rounded-lg text-sm font-black" :class="picked === i ? 'bg-cream text-ink' : 'bg-ink/8'">{{ letters[i] }}</span>
          {{ opt }}
        </button>
      </div>

      <form v-else class="mt-5" @submit.prevent="submitNumeric">
        <label class="sr-only" for="guess">Tahminin</label>
        <div class="flex items-center gap-2 rounded-2xl border-2 border-line bg-cream px-4 focus-within:border-ink">
          <input
            id="guess"
            v-model="numeric"
            inputmode="decimal"
            autocomplete="off"
            placeholder="Tahminin"
            class="min-h-14 w-full bg-transparent text-2xl font-black outline-none placeholder:text-ink/25"
            :disabled="locked"
          />
          <span v-if="q.unit_label" class="shrink-0 font-bold text-ink-soft">{{ q.unit_label }}</span>
        </div>
        <PButton class="mt-3" block :disabled="locked || parsed === null">Tahmini gönder</PButton>
      </form>

      <p v-if="turn.you_answered" class="mt-4 text-center text-sm font-bold text-ink-soft">Cevabın gönderildi, rakip bekleniyor…</p>
    </div>
  </div>
</template>
