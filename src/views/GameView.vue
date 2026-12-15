<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMatchStore } from '@/stores/matchStore'
import type { AbilityPayload, Answer, DistrictCode, GateCode, PublicQuestion, RevealedTurn } from '@/types/api'
import IstanbulMap from '@/components/map/IstanbulMap.vue'
import QuizModal from '@/components/quiz/QuizModal.vue'
import PlayerChip from '@/components/ui/PlayerChip.vue'
import TimerBar from '@/components/ui/TimerBar.vue'
import { categoryMeta } from '@/components/ui/categories'
import { playerColors } from '@/data/avatars'
import { ABILITY_NAMES } from '@/data/abilities'
import AbilitySheet from '@/components/game/AbilitySheet.vue'
import GateStrip from '@/components/game/GateStrip.vue'
import { isMuted, playCapture, playClash, playBreach, playCorrect, playLoss, playWrong, setMuted } from '@/audio/sfx'

const route = useRoute()
const router = useRouter()
const match = useMatchStore()
const id = route.params.id as string

onMounted(() => match.attach(id))
onBeforeUnmount(() => {
  match.detach()
  clearTimeout(autoStartTimer)
  clearTimeout(revealTimer)
  clearTimeout(resultTimer)
  clearTimeout(toastTimer)
})

const s = computed(() => match.state)
const colors = computed(() => playerColors(s.value?.players ?? []))
const meId = computed(() => s.value?.you.player_id ?? '')
const oppName = computed(() => match.opponent?.username ?? 'Rakip')

let resultTimer: ReturnType<typeof setTimeout> | undefined
// ---- yönlendirmeler
watch(
  () => [s.value?.status, match.fatal] as const,
  ([status, fatal]) => {
    if (fatal) void router.replace({ name: 'home' })
    else if (status === 'waiting') void router.replace({ name: 'lobby', params: { id } })
    else if (status === 'completed') {
      // Son hamlenin (ilçe değişimi, düello) görülebilmesi için sonuç ekranı biraz gecikmeli açılır
      const natural = s.value?.result?.reason === 'time_up' || s.value?.result?.reason === 'all_conquered'
      clearTimeout(resultTimer)
      resultTimer = setTimeout(() => void router.replace({ name: 'result', params: { id } }), natural ? 5200 : 0)
    }
    else if (status === 'cancelled') void router.replace({ name: 'home' })
  },
)

// ---- süre göstergeleri
const matchRemaining = computed(() => (s.value ? match.remainingSeconds(s.value.match_ends_at) : 0))
/** Süre bitti ama başlamış tur/ilçe seçimi tamamlanıyor */
const lastMove = computed(() => s.value?.status === 'in_progress' && matchRemaining.value <= 0 && s.value.step !== 'idle')
const clock = computed(() => {
  const t = Math.ceil(matchRemaining.value)
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`
})
const stepRemaining = computed(() => (s.value ? match.remainingSeconds(s.value.step_deadline) : 0))

// ---- durum türevleri
const turn = computed(() => s.value?.active_turn ?? null)
const pending = computed(() => s.value?.pending_selection ?? null)
const iAmInTurn = computed(() => !!turn.value && [turn.value.attacker_id, turn.value.defender_id].includes(meId.value))
const iPick = computed(() => pending.value?.player_id === meId.value)
const nameOf = (code: DistrictCode | null | undefined) => s.value?.districts.find((d) => d.code === code)?.name ?? ''
const playerName = (pid: string | null) => (pid === meId.value ? 'Sen' : (s.value?.players.find((p) => p.id === pid)?.username ?? 'Rakip'))

const selectable = computed<DistrictCode[]>(() => {
  const st = s.value
  if (!st || st.status !== 'in_progress') return []
  const owned = (pid: string | undefined) => st.districts.filter((d) => d.owner_id === pid).map((d) => d.code)
  if (st.step === 'idle' && st.is_my_turn && st.phase === 'challenge') return st.attackable
  if (st.step === 'selecting' && iPick.value) {
    if (pending.value?.kind === 'claim') return st.districts.filter((d) => d.owner_id === null).map((d) => d.code)
    if (pending.value?.kind === 'retake') return owned(match.opponent?.id)
    return owned(meId.value)
  }
  return []
})
const selected = ref<DistrictCode | null>(null)

/** İlçeye dokunmak yeterli: ayrıca onay sorulmaz. */
async function onPick(code: DistrictCode) {
  if (!s.value || match.busy || !selectable.value.includes(code)) return
  selected.value = code
  const kind = pending.value?.kind
  const ok = s.value.step === 'idle' ? await match.startTurn(code) : kind === 'claim' || kind === 'retake' ? await match.claim(code) : await match.forfeit(code)
  if (!ok) selected.value = null
}
watch(selectable, (now) => {
  if (!now.length) selected.value = null
})

// ---- Fetih aşamasında soru otomatik başlar (kısa bir nefes payıyla)
let autoStartTimer: ReturnType<typeof setTimeout> | undefined
const inSiege = computed(() => s.value?.phase === 'capital_siege')
const siegeGates = computed(() => {
  const sg = s.value?.siege
  const row = s.value?.gates.find((x) => x.defender_id === sg?.defender_id)
  return row?.gates ?? []
})
const nextGate = computed<GateCode | null>(() => siegeGates.value.find((x) => !x.is_breached)?.code ?? null)
const lagimciArmed = computed(() => s.value?.effects.armed_by === meId.value && s.value?.effects.armed_ability === 'lagimci')
const shouldAutoStart = computed(
  () =>
    s.value?.status === 'in_progress' &&
    s.value.step === 'idle' &&
    s.value.is_my_turn &&
    (s.value.phase === 'conquest' || (s.value.phase === 'capital_siege' && !lagimciArmed.value)),
)
function pickGate(code: GateCode) {
  if (lagimciArmed.value && s.value?.step === 'idle' && s.value.is_my_turn) void match.startTurn(code)
}
watch(
  shouldAutoStart,
  (on) => {
    clearTimeout(autoStartTimer)
    if (on) autoStartTimer = setTimeout(() => shouldAutoStart.value && void match.startTurn(), 3200) // önceki fethin animasyonu bitsin
  },
  { immediate: true },
)

// ---- Ses: ilçe kazanma / kaybetme
let prevOwners: Record<string, string | null> | null = null
watch(
  () => s.value?.districts,
  (ds) => {
    if (!ds) return
    const cur = Object.fromEntries(ds.map((d) => [d.code, d.owner_id])) as Record<string, string | null>
    if (prevOwners) {
      let gained = false
      let lost = false
      let duel = false
      for (const [code, ownerId] of Object.entries(cur)) {
        if (ownerId && ownerId !== prevOwners[code]) {
          ownerId === meId.value ? (gained = true) : (lost = true)
          if (prevOwners[code]) duel = true
        }
      }
      // Meydan okumada önce piyonlar çarpışır, sonra fetih sesi gelir (haritadaki animasyonla eşzamanlı)
      const delay = duel ? 1100 : 0
      if (duel) playClash()
      if (gained) setTimeout(playCapture, delay)
      else if (lost) setTimeout(playLoss, delay)
    }
    prevOwners = cur
  },
  { immediate: true },
)
// ---- Yetenek kullanımı bildirimi + kuşatma kapısı yıkımı
const toast = ref<string | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | undefined
function showToast(text: string) {
  toast.value = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = null), 3500)
}
const usedFlags = new Map<string, boolean>()
watch(
  () => s.value?.players,
  (ps) => {
    for (const p of ps ?? []) {
      const was = usedFlags.get(p.id)
      if (was === false && p.ability_used && p.ability) showToast(`${p.id === meId.value ? 'Sen' : p.username}: ${ABILITY_NAMES[p.ability]}!`)
      usedFlags.set(p.id, p.ability_used)
    }
  },
  { immediate: true },
)
let prevBreached = -1
watch(
  () => siegeGates.value.filter((x) => x.is_breached).length,
  (n) => {
    if (prevBreached >= 0 && n > prevBreached) playBreach()
    prevBreached = n
  },
  { immediate: true },
)
const banners = computed(() => {
  const st = s.value
  if (!st || st.status !== 'in_progress') return []
  const out: string[] = []
  if (st.effects.mehter_target === meId.value) out.push('Hücum Marşı! Sıradaki turunda süren 9 sn ve kategori gizli.')
  if (st.effects.armed_by && st.effects.armed_by !== meId.value && st.effects.armed_ability) out.push(`${oppName.value}, ${ABILITY_NAMES[st.effects.armed_ability]} yeteneğini hazırladı.`)
  if (st.effects.akinci_chain === meId.value && st.step === 'idle') out.push('Yıldırım Baskını: ikinci saldırını seç! Yanılırsan 2 ilçe kaybedersin.')
  return out
})

// ---- Yetenek paneli
const abilityOpen = ref(false)
const ability = computed(() => s.value?.ability ?? null)
const penaltyAbility = computed(() => !!ability.value?.usable && ['sipahi', 'kazasker'].includes(ability.value.key))
async function useAbility(payload: AbilityPayload) {
  if (await match.activateAbility(payload)) abilityOpen.value = false
}

const muted = ref(isMuted())
function toggleSound() {
  muted.value = !muted.value
  setMuted(muted.value)
}

// ---- Tur sonucu kartı
const reveal = ref<RevealedTurn | null>(null)
const quizReveal = ref<RevealedTurn | null>(null)
let revealTimer: ReturnType<typeof setTimeout> | undefined
let seenTurn: string | null | undefined
watch(
  () => [s.value?.id, s.value?.last_turn?.id] as const,
  ([sid, tid]) => {
    if (!sid) return
    if (seenTurn === undefined) {
      seenTurn = tid ?? null // sayfa ortasında açıldıysa eski turu gösterme
      return
    }
    if (tid && tid !== seenTurn) {
      seenTurn = tid
      const lt = s.value!.last_turn!
      if (lt.attacker_id === meId.value || lt.defender_id === meId.value) {
        ;(lt.attacker_won === (lt.attacker_id === meId.value) ? playCorrect : playWrong)()
      }
      clearTimeout(revealTimer)
      if (lt.attacker_id === meId.value || lt.defender_id === meId.value) {
        // Katılımcıya cevaplar soru ekranında (yeşil/kırmızı) gösterilir
        quizReveal.value = lt
        revealTimer = setTimeout(() => (quizReveal.value = null), 3800)
      } else {
        reveal.value = lt
        revealTimer = setTimeout(() => (reveal.value = null), 7000)
      }
    }
  },
  { immediate: true },
)

function fmtAnswer(q: PublicQuestion, a: Answer | null | undefined): string {
  if (!a) return 'cevap yok'
  if (a.option_index !== undefined) return `${'ABCD'[a.option_index]}) ${q.options?.[a.option_index] ?? ''}`
  return `${a.numeric_value} ${q.unit_label ?? ''}`.trim()
}
const revealView = computed(() => {
  const r = reveal.value
  if (!r || !s.value) return null
  const attacker = playerName(r.attacker_id)
  const challenge = r.defender_id !== null
  const won = r.attacker_won
  const gate = r.target_gate_code ? siegeGates.value.find((x) => x.code === r.target_gate_code)?.name : null
  const headline = gate
    ? won ? `${attacker} ${gate} kapısını yıktı` : `${attacker} kapıyı yıkamadı, kuşatma kırıldı`
    : challenge
    ? won ? `${attacker} ${nameOf(r.target_district_code)} ilçesini fethetti` : `${attacker} bilemedi, ilçe devrediliyor`
    : won ? `${attacker} doğru bildi` : `${attacker} bilemedi`
  const mine = r.attacker_id === meId.value ? r.attacker_answer : r.defender_answer
  const theirs = r.attacker_id === meId.value ? r.defender_answer : r.attacker_answer
  const iAnswered = r.attacker_id === meId.value || r.defender_id === meId.value
  return {
    headline,
    good: won === (r.attacker_id === meId.value),
    category: categoryMeta(r.question.category),
    correct: fmtAnswer(r.question, r.correct_answer),
    mine: iAnswered ? fmtAnswer(r.question, mine) : null,
    theirs: iAnswered && challenge ? fmtAnswer(r.question, theirs) : r.attacker_id !== meId.value ? fmtAnswer(r.question, r.attacker_answer) : null,
  }
})

// ---- Soru modalı
const quizContext = computed(() => {
  const t = quizReveal.value ?? turn.value
  if (!t) return ''
  if ('duel' in t && t.duel) return 'Kazasker düellosu: en yakın tahmin kazanır'
  if (inSiege.value && !t.defender_id) return t.attacker_id === meId.value ? 'Sur kapısına saldırıyorsun' : 'Başkent kuşatılıyor'
  if (!t.defender_id) return 'Boş ilçe için'
  const place = nameOf(t.target_district_code) + ('stages' in t && t.stages > 1 ? ` (tahkimatlı: soru ${t.stage}/${t.stages})` : '')
  return t.attacker_id === meId.value ? `${place} için meydan okuyorsun` : `${playerName(t.attacker_id)} ${place} ilçeni alıyor`
})
const quizTotal = computed(() => turn.value?.time_limit_seconds ?? 15)
const quizRemaining = computed(() => (turn.value ? match.remainingSeconds(turn.value.deadline) : 0))

function onAnswer(a: Answer) {
  if (turn.value) void match.submitAnswer(turn.value.id, a)
}
async function giveUp() {
  if (window.confirm('Maçtan çekilirsen rakibin kazanır. Emin misin?')) await match.leave()
}
</script>

<template>
  <main v-if="s" class="mx-auto flex min-h-dvh max-w-2xl flex-col gap-3 px-3 py-3 sm:px-5">
    <div v-if="match.error" class="rounded-2xl bg-p1/30 px-4 py-2 text-center text-sm font-bold" role="alert">{{ match.error }}</div>

    <header class="flex flex-wrap items-center gap-2 sm:flex-nowrap">
      <PlayerChip v-for="p in s.players.slice(0, 1)" :key="p.id" :player="p" :active="s.current_turn_player_id === p.id" :is-you="p.id === meId" :color="colors[p.id] ?? '#8D99AE'" />
      <div class="order-first w-full shrink-0 px-1 text-center leading-none sm:order-none sm:w-auto">
        <div class="text-2xl font-black tabular-nums" :class="matchRemaining <= 30 ? 'text-p1' : ''" aria-label="Kalan süre">{{ clock }}</div>
        <div class="mt-1 text-[10px] font-extrabold uppercase tracking-wider" :class="lastMove ? 'animate-pulse text-p1' : 'text-ink-soft'">{{ lastMove ? 'Son hamle' : 'Akritas' }}</div>
      </div>
      <PlayerChip v-for="p in s.players.slice(1)" :key="p.id" :player="p" :active="s.current_turn_player_id === p.id" :is-you="p.id === meId" :color="colors[p.id] ?? '#8D99AE'" />
    </header>

    <section class="flex flex-1 items-center"><IstanbulMap :districts="s.districts" :players="s.players" :selectable="selectable" :selected="selected" :me-id="meId" :turn-count="s.turn_count" @select="onPick" /></section>

    <GateStrip v-if="inSiege && s.siege" :gates="siegeGates" :defender-name="playerName(s.siege.defender_id)" :pickable="lagimciArmed" :next="nextGate" @pick="pickGate" />

    <div v-for="b in banners" :key="b" class="rounded-2xl bg-cat-closest/70 px-4 py-2 text-center text-sm font-extrabold">{{ b }}</div>

    <!-- Tur sonucu -->
    <Transition name="fade">
      <section v-if="revealView" class="rounded-card bg-surface p-4 shadow-soft" role="status" @click="reveal = null">
        <div class="flex items-center justify-between gap-2">
          <p class="font-extrabold" :class="revealView.good ? '' : 'text-ink-soft'">{{ revealView.headline }}</p>
          <span class="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold" :style="{ background: revealView.category.color }">{{ revealView.category.label }}</span>
        </div>
        <p class="mt-1 text-sm font-semibold text-ink-soft">
          Doğru cevap: <b class="text-ink">{{ revealView.correct }}</b>
          <template v-if="revealView.mine"> · Sen: {{ revealView.mine }}</template>
          <template v-if="revealView.theirs"> · {{ oppName }}: {{ revealView.theirs }}</template>
        </p>
      </section>
    </Transition>

    <!-- Aksiyon paneli -->
    <section class="rounded-card bg-surface p-4 shadow-soft" aria-live="polite">
      <template v-if="s.step === 'idle' && s.is_my_turn && s.phase === 'conquest'">
        <p class="font-extrabold">Sıra sende! Soru geliyor…</p>
      </template>

      <template v-else-if="s.step === 'idle' && s.is_my_turn && inSiege">
        <p class="font-extrabold">{{ lagimciArmed ? 'Sur Altı Tüneli: yıkmak istediğin kapıya dokun' : 'Başkent kuşatması başlıyor, kapıya saldırı!' }}</p>
      </template>

      <template v-else-if="s.step === 'idle' && s.is_my_turn">
        <div class="flex items-center justify-between gap-3">
          <p class="font-extrabold">Meydan okumak için komşu bir rakip ilçeye dokun</p>
          <span class="text-sm font-black tabular-nums text-ink-soft">{{ Math.ceil(stepRemaining) }}</span>
        </div>
        <p class="mt-1 text-sm font-semibold text-ink-soft">Dokunduğun ilçe için soru hemen gelir.</p>
      </template>

      <template v-else-if="s.step === 'selecting' && iPick">
        <div class="flex items-center justify-between gap-3">
          <p class="font-extrabold">{{ pending?.kind === 'claim' ? 'Doğru bildin! Fethedeceğin boş ilçeyi seç' : pending?.kind === 'retake' ? 'Kuşatma kırıldı! Rakibin bir ilçesini geri al' : 'Bilemedin. Rakibe devredeceğin ilçeni seç' }}</p>
          <span class="text-sm font-black tabular-nums text-ink-soft">{{ Math.ceil(match.remainingSeconds(pending?.deadline)) }}</span>
        </div>
        <p class="mt-1 text-sm font-semibold text-ink-soft">Haritada bir ilçeye dokun.</p>
      </template>

      <template v-else-if="s.step === 'selecting'">
        <p class="font-extrabold">{{ oppName }} ilçe seçiyor…</p>
      </template>

      <template v-else-if="s.step === 'answering' && iAmInTurn">
        <p class="font-extrabold">Soruyu cevapla!</p>
      </template>

      <template v-else-if="s.step === 'answering'">
        <p class="mb-2 font-extrabold">{{ oppName }} soruyu cevaplıyor…</p>
        <TimerBar :remaining="quizRemaining" :total="quizTotal" />
      </template>

      <template v-else>
        <p class="font-extrabold">{{ oppName }} hamle yapıyor…</p>
      </template>
    </section>

    <button
      v-if="ability && (ability.usable || !ability.used)"
      class="chunky mx-auto flex min-h-12 items-center gap-2 rounded-2xl border-2 px-4 py-2 text-sm font-extrabold"
      :class="[ability.usable ? 'border-ink bg-sun' : 'border-line bg-cream text-ink-soft shadow-none', penaltyAbility ? 'animate-pulse border-p1 bg-p1/30' : '']"
      :disabled="!ability.usable"
      :title="ability.reason ?? ability.description"
      @click="abilityOpen = true"
    >
      ⚡ {{ ability.name }}
      <span v-if="!ability.usable" class="text-[11px] font-bold">(şu an değil)</span>
    </button>
    <p v-else-if="ability?.used" class="text-center text-xs font-bold text-ink-soft">{{ ability.name }} kullanıldı</p>

    <footer class="flex items-center justify-center gap-2 text-center">
      <button class="rounded-xl px-3 py-2 text-xs font-bold text-ink-soft hover:bg-ink/5" :aria-pressed="muted" @click="toggleSound">{{ muted ? '🔇 Ses kapalı' : '🔊 Ses açık' }}</button>
      <button class="rounded-xl px-3 py-2 text-xs font-bold text-ink-soft hover:bg-ink/5" @click="giveUp">Maçtan çekil</button>
    </footer>

    <Transition name="fade">
      <div v-if="toast" class="fixed inset-x-0 top-4 z-50 mx-auto w-fit max-w-[90vw] rounded-2xl bg-ink px-5 py-3 text-center font-extrabold text-cream shadow-soft" role="status">⚡ {{ toast }}</div>
    </Transition>
    <AbilitySheet v-if="abilityOpen && ability" :ability="ability" :districts="s.districts" :me-id="meId" :busy="match.busy" @close="abilityOpen = false" @activate="useAbility" />

    <QuizModal v-if="quizReveal || (turn && iAmInTurn)" :turn="quizReveal ? null : turn" :reveal="quizReveal" :me-id="meId" :opp-name="oppName" :remaining="quizRemaining" :total="quizTotal" :joker="s.joker" :busy="match.busy" :context="quizContext" @answer="onAnswer" @joker="match.useJoker()" />
  </main>
  <p v-else class="mt-32 text-center font-bold text-ink-soft" role="status">Maç yükleniyor…</p>
</template>

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}
</style>
