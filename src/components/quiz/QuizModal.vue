<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { ActiveTurn, Answer, JokerView, RevealedTurn } from '@/types/api'
import Confetti from '@/components/ui/Confetti.vue'
import TimerBar from '@/components/ui/TimerBar.vue'
import { categoryMeta } from '@/components/ui/categories'

/**
 * Tam ekran soru. Cevap verilirken yalnızca kendi seçimin görünür; tur bitince
 * (`reveal` dolunca) doğru cevap yeşil, yanlış verilen cevaplar kırmızı yanar.
 */
const props = defineProps<{
  turn: ActiveTurn | null
  reveal: RevealedTurn | null
  meId: string
  oppName: string
  remaining: number
  busy: boolean
  context: string
  total: number
  joker: JokerView | null
}>()
const emit = defineEmits<{ answer: [Answer]; joker: [] }>()

const q = computed(() => (props.reveal ?? props.turn)!.question)
const meta = computed(() => categoryMeta(q.value.category))
const picked = ref<number | null>(null)
const digits = ref('')
const submitted = computed(() => !!props.turn?.you_answered || (picked.value !== null && !props.reveal))
const locked = computed(() => props.busy || !!props.turn?.you_answered || !!props.reveal)

watch(
  () => props.turn?.id,
  () => {
    picked.value = null
    digits.value = ''
  },
)

// ---- çoktan seçmeli
const letters = ['A', 'B', 'C', 'D']
function choose(i: number) {
  if (locked.value) return
  picked.value = i
  emit('answer', { option_index: i })
}
const amAttacker = computed(() => props.reveal?.attacker_id === props.meId)
const myAnswer = computed(() => (amAttacker.value ? props.reveal?.attacker_answer : props.reveal?.defender_answer) ?? null)
const oppAnswer = computed(() => (amAttacker.value ? props.reveal?.defender_answer : props.reveal?.attacker_answer) ?? null)

function optionState(i: number): 'idle' | 'mine' | 'correct' | 'wrong' {
  const r = props.reveal
  if (!r) return picked.value === i ? 'mine' : 'idle'
  if (r.correct_answer.option_index === i) return 'correct'
  if (myAnswer.value?.option_index === i || oppAnswer.value?.option_index === i) return 'wrong'
  return 'idle'
}
const OPTION_CLASS = {
  idle: 'border-ink/80 bg-white',
  mine: 'border-ink bg-ink text-white',
  correct: 'border-ink bg-ok text-white anim-bounce-ok',
  wrong: 'border-ink bg-bad text-white anim-shake',
}
/** Şık harfi rozetinin canlı renkleri (A-D) */
const LETTER_COLORS = ['#ff6b6b', '#2ed8e0', '#ffcf33', '#19c37d']
const removed = computed(() => (props.reveal ? [] : (props.joker?.hint?.removed_options ?? [])))
const rangeHint = computed(() => (props.reveal ? null : (props.joker?.hint?.range ?? null)))
const iWon = computed(() => {
  const r = props.reveal
  if (!r) return false
  return amAttacker.value ? r.attacker_won === true : r.attacker_won === false
})
const showJoker = computed(() => !props.reveal && !!props.joker && !props.joker.used && !props.turn?.you_answered)
function whoPicked(i: number): string[] {
  if (!props.reveal) return []
  const out: string[] = []
  if (myAnswer.value?.option_index === i) out.push('Sen')
  if (oppAnswer.value?.option_index === i) out.push(props.oppName)
  return out
}

// ---- tahmin (tuş takımı)
const parsed = computed(() => {
  const n = Number(digits.value.replace(',', '.'))
  return digits.value !== '' && digits.value !== '-' && Number.isFinite(n) ? n : null
})
function press(key: string) {
  if (locked.value) return
  if (key === 'back') digits.value = digits.value.slice(0, -1)
  else if (key === ',') {
    if (!digits.value.includes(',')) digits.value = (digits.value || '0') + ','
  } else if (digits.value.replace(/[-,]/g, '').length < 12) digits.value += key
}
function submitGuess() {
  if (locked.value || parsed.value === null) return
  emit('answer', { numeric_value: parsed.value })
}
function onKey(e: KeyboardEvent) {
  if (q.value.type !== 'numeric_guess' || e.metaKey || e.ctrlKey) return
  if (/^[0-9]$/.test(e.key)) press(e.key)
  else if (e.key === ',' || e.key === '.') press(',')
  else if (e.key === 'Backspace') press('back')
  else if (e.key === 'Enter') submitGuess()
  else return
  e.preventDefault()
}
onMounted(() => window.addEventListener('keydown', onKey))
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

const fmt = (n: number) => n.toLocaleString('tr-TR', { maximumFractionDigits: 4 })
/** Binlik ayracı: yalnızca tam kısma uygulanır */
const shownGuess = computed(() => {
  if (digits.value === '') return '—'
  const [int, frac] = digits.value.split(',')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return frac === undefined ? grouped : `${grouped},${frac}`
})
const unit = computed(() => q.value.unit_label ?? '')

/** Tahmin sonucu satırları: kazanan yeşil, diğeri kırmızı */
const guessRows = computed(() => {
  const r = props.reveal
  if (!r) return []
  const mineWon = amAttacker.value ? r.attacker_won === true : r.attacker_won === false
  const rows: { who: string; value: number | null; good: boolean }[] = []
  const mineVal = myAnswer.value?.numeric_value ?? null
  rows.push({ who: 'Sen', value: mineVal, good: mineVal !== null && (r.defender_id ? mineWon : r.attacker_won === true) })
  if (r.defender_id) {
    const oppVal = oppAnswer.value?.numeric_value ?? null
    rows.push({ who: props.oppName, value: oppVal, good: oppVal !== null && !mineWon })
  }
  return rows
})
</script>

<template>
  <div class="fixed inset-0 z-30 flex flex-col overflow-y-auto bg-cream" role="dialog" aria-modal="true" aria-label="Soru">
    <div class="mx-auto flex min-h-full w-full max-w-lg flex-col px-4 pb-5 pt-4">
      <!-- üst şerit -->
      <div class="flex items-center justify-between gap-3">
        <span class="rounded-full px-3.5 py-1.5 text-sm font-extrabold text-ink" :style="{ background: meta.color }">{{ meta.label }}</span>
        <span class="min-w-0 flex-1 text-center text-xs font-bold text-ink-soft">
          <span v-if="turn && !reveal" class="mr-1" :title="['Kolay', 'Orta', 'Zor'][(turn.difficulty || 1) - 1]">{{ '🔥'.repeat(Math.max(1, turn.difficulty || 1)) }}</span>
          <span class="truncate">{{ context }}</span>
        </span>
        <span v-if="!reveal" class="grid size-11 place-items-center rounded-full border-2 border-ink text-xl font-black tabular-nums" :class="remaining <= 5 ? 'anim-tick bg-bad text-white' : 'bg-white'">{{ Math.min(total, Math.ceil(remaining)) }}</span>
        <span v-else class="size-11" />
      </div>
      <TimerBar v-if="!reveal" class="mt-3" :remaining="remaining" :total="total" />
      <div v-else class="mt-3 h-3" />

      <!-- soru kartı -->
      <div :key="(reveal ?? turn)?.id" class="anim-pop mt-4 rounded-card border-2 border-ink p-6 text-center shadow-soft" :style="{ background: meta.color }">
        <h2 class="text-2xl font-extrabold leading-snug text-ink">{{ q.prompt }}</h2>
      </div>

      <!-- joker ipucu -->
      <p v-if="rangeHint" class="anim-pop mt-3 rounded-2xl border-2 border-ink bg-sun px-4 py-2 text-center text-sm font-extrabold">
        💡 Cevap {{ fmt(rangeHint[0]) }} ile {{ fmt(rangeHint[1]) }} arasında {{ unit }}
      </p>

      <!-- çoktan seçmeli -->
      <div v-if="q.type === 'multiple_choice'" class="mt-5 grid flex-1 content-start gap-3">
        <button
          v-for="(opt, i) in q.options"
          :key="i"
          class="anim-slide chunky relative flex min-h-16 items-center gap-3 rounded-2xl border-[3px] px-4 py-3 text-left text-lg font-bold"
          :class="[OPTION_CLASS[optionState(i)], reveal && optionState(i) === 'idle' ? 'opacity-50' : '', removed.includes(i) ? 'pointer-events-none opacity-25 line-through' : '']"
          :style="{ animationDelay: `${i * 70}ms` }"
          :disabled="locked || removed.includes(i)"
          @click="choose(i)"
        >
          <span class="grid size-9 shrink-0 place-items-center rounded-xl border-2 border-ink text-base font-black text-ink" :style="{ background: LETTER_COLORS[i] }">{{ letters[i] }}</span>
          <span class="flex-1">{{ opt }}</span>
          <span v-if="reveal && whoPicked(i).length" class="flex shrink-0 flex-col items-end gap-0.5">
            <span v-for="w in whoPicked(i)" :key="w" class="rounded-full bg-white/30 px-2 py-0.5 text-[11px] font-extrabold">{{ w }}</span>
          </span>
        </button>
      </div>

      <!-- tahmin -->
      <div v-else class="mt-5 flex flex-1 flex-col">
        <template v-if="!reveal">
          <div class="rounded-card border-[3px] bg-surface px-5 py-6 text-center shadow-soft" :class="digits ? 'border-ink' : 'border-ink/30'">
            <div class="truncate text-5xl font-black tabular-nums" :class="digits ? 'text-ink' : 'text-ink/20'">{{ shownGuess }}</div>
            <div v-if="unit" class="mt-1 text-sm font-bold text-ink-soft">{{ unit }}</div>
          </div>
          <div class="mt-4 grid grid-cols-3 gap-2.5">
            <button
              v-for="k in ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'back']"
              :key="k"
              type="button"
              class="chunky min-h-14 rounded-2xl border-2 border-ink bg-white text-2xl font-black disabled:opacity-50"
              :disabled="locked"
              :aria-label="k === 'back' ? 'Sil' : k"
              @click="press(k)"
            >
              {{ k === 'back' ? '⌫' : k }}
            </button>
          </div>
          <button type="button" class="chunky mt-4 min-h-14 w-full rounded-2xl border-2 border-ink bg-grape text-lg font-extrabold text-white disabled:opacity-40" :disabled="locked || parsed === null" @click="submitGuess">Tahmini gönder</button>
        </template>

        <template v-else>
          <div class="anim-pop rounded-card border-2 border-ink bg-ok p-5 text-center text-white shadow-soft">
            <div class="text-sm font-extrabold uppercase tracking-wider opacity-90">Doğru cevap</div>
            <div class="mt-1 text-4xl font-black tabular-nums">{{ fmt(reveal.correct_answer.numeric_value ?? 0) }} <span class="text-xl">{{ unit }}</span></div>
          </div>
          <div class="mt-3 grid gap-2.5">
            <div v-for="row in guessRows" :key="row.who" class="anim-slide flex items-center justify-between rounded-2xl border-2 border-ink px-5 py-4 text-white" :class="row.value === null ? 'bg-ink-soft' : row.good ? 'bg-ok' : 'bg-bad'">
              <span class="font-extrabold">{{ row.who }}</span>
              <span class="text-xl font-black tabular-nums">{{ row.value === null ? 'cevap yok' : `${fmt(row.value)} ${unit}` }}</span>
            </div>
          </div>
        </template>
      </div>

      <button
        v-if="showJoker"
        type="button"
        class="chunky mx-auto mt-5 flex min-h-12 items-center gap-2 rounded-2xl border-2 border-ink bg-sun px-5 py-2 font-extrabold disabled:opacity-40"
        :disabled="!joker!.usable || busy"
        @click="emit('joker')"
      >
        {{ q.type === 'multiple_choice' ? '✂️ Yarı yarıya joker' : '💡 Aralık jokeri' }}
        <span class="rounded-full bg-ink px-2 py-0.5 text-[11px] text-white">1 hak</span>
      </button>
      <p v-if="submitted && !reveal" class="mt-4 text-center text-sm font-bold text-ink-soft">Cevabın gönderildi, rakip bekleniyor…</p>
      <Confetti v-if="reveal && iWon" :key="reveal.id" />
    </div>
  </div>
</template>
