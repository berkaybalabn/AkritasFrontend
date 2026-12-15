<script setup lang="ts">
import Confetti from '@/components/ui/Confetti.vue'
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMatchStore } from '@/stores/matchStore'
import IstanbulMap from '@/components/map/IstanbulMap.vue'
import PButton from '@/components/ui/PButton.vue'
import PawnToken from '@/components/ui/PawnToken.vue'
import { playerColors } from '@/data/avatars'
import { playDefeat, playDraw, playVictory } from '@/audio/sfx'

const route = useRoute()
const router = useRouter()
const match = useMatchStore()
const id = route.params.id as string

onMounted(() => match.attach(id))
onBeforeUnmount(() => match.detach())

const s = computed(() => match.state)
const colors = computed(() => playerColors(s.value?.players ?? []))
const verdict = computed(() => {
  const r = s.value?.result
  if (!r) return null
  if (r.is_draw) return { title: 'Berabere!', tone: 'bg-cat-closest' }
  return r.winner_id === s.value?.you.player_id
    ? { title: 'Kazandın! 🏆', tone: 'bg-p2' }
    : { title: 'Kaybettin', tone: 'bg-p1' }
})
const outcome = computed(() => (!s.value?.result ? null : s.value.result.is_draw ? 'draw' : s.value.result.winner_id === s.value.you.player_id ? 'win' : 'lose'))
watch(
  outcome,
  (o) => {
    if (o === 'win') playVictory()
    else if (o === 'lose') playDefeat()
    else if (o === 'draw') playDraw()
  },
  { immediate: true },
)
const reason = computed(() => {
  const r = s.value?.result
  if (!r) return ''
  const won = r.winner_id === s.value?.you.player_id
  return {
    time_up: 'Süre doldu, ilçe sayıları karşılaştırıldı.',
    capital_conquered: won ? 'Başkenti fethettin: tam zafer!' : 'Başkentin düştü: tüm sur kapıların yıkıldı.',
    all_conquered: won ? 'Rakibin tüm ilçelerini fethettin.' : 'Tüm ilçelerin fethedildi.',
    forfeit: won ? 'Rakip maçtan çekildi.' : 'Maçtan çekildin.',
    disconnect: won ? 'Rakibin bağlantısı koptu.' : 'Bağlantın koptuğu için maç sona erdi.',
    expired: 'Oda süresi doldu.',
    cancelled: 'Oda kapatıldı.',
  }[r.reason]
})

function again() {
  match.reset()
  void router.replace({ name: 'home' })
}
</script>

<template>
  <main class="mx-auto min-h-dvh max-w-md px-5 py-8">
    <Confetti v-if="s && s.result?.winner_id === s.you.player_id" big />
    <template v-if="s && verdict">
      <div class="rounded-card p-6 text-center shadow-soft" :class="verdict.tone">
        <h1 class="anim-pop text-4xl font-black">{{ verdict.title }}</h1>
        <p class="mt-2 font-bold">{{ reason }}</p>
      </div>

      <div class="mt-4 flex gap-3">
        <div v-for="p in s.players" :key="p.id" class="flex-1 rounded-2xl bg-surface p-4 text-center shadow-soft">
          <PawnToken :avatar="p.avatar" :color="colors[p.id]" class="mx-auto mb-1 h-16 w-12" />
          <p class="truncate text-sm font-extrabold">{{ p.username }}{{ p.id === s.you.player_id ? ' (Sen)' : '' }}</p>
          <p class="text-4xl font-black" :style="{ color: 'var(--color-ink)' }">{{ p.district_count }}</p>
          <p class="mt-1 text-xs font-bold text-ink-soft">ilçe</p>
        </div>
      </div>

      <div class="mt-4"><IstanbulMap :districts="s.districts" :players="s.players" /></div>

      <PButton class="mt-6" block @click="again">Yeni oyun</PButton>
    </template>
    <p v-else class="mt-24 text-center font-bold text-ink-soft" role="status">Sonuç yükleniyor…</p>
  </main>
</template>
