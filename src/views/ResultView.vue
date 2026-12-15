<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMatchStore } from '@/stores/matchStore'
import IstanbulMap from '@/components/map/IstanbulMap.vue'
import PButton from '@/components/ui/PButton.vue'

const route = useRoute()
const router = useRouter()
const match = useMatchStore()
const id = route.params.id as string

onMounted(() => match.attach(id))
onBeforeUnmount(() => match.detach())

const s = computed(() => match.state)
const verdict = computed(() => {
  const r = s.value?.result
  if (!r) return null
  if (r.is_draw) return { title: 'Berabere!', tone: 'bg-cat-closest' }
  return r.winner_id === s.value?.you.player_id
    ? { title: 'Kazandın! 🏆', tone: 'bg-p2' }
    : { title: 'Kaybettin', tone: 'bg-p1' }
})
const reason = computed(() => {
  const r = s.value?.result
  if (!r) return ''
  const won = r.winner_id === s.value?.you.player_id
  return {
    time_up: 'Süre doldu, ilçe sayıları karşılaştırıldı.',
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
    <template v-if="s && verdict">
      <div class="rounded-card p-6 text-center shadow-soft" :class="verdict.tone">
        <h1 class="text-4xl font-black">{{ verdict.title }}</h1>
        <p class="mt-2 font-bold">{{ reason }}</p>
      </div>

      <div class="mt-4 flex gap-3">
        <div v-for="p in s.players" :key="p.id" class="flex-1 rounded-2xl bg-surface p-4 text-center shadow-soft">
          <p class="truncate text-sm font-extrabold">{{ p.username }}{{ p.id === s.you.player_id ? ' (Sen)' : '' }}</p>
          <p class="text-4xl font-black" :style="{ color: 'var(--color-ink)' }">{{ p.district_count }}</p>
          <span class="mx-auto mt-1 block h-1.5 w-10 rounded-full" :style="{ background: p.slot === 1 ? 'var(--color-p1)' : 'var(--color-p2)' }" />
          <p class="mt-1 text-xs font-bold text-ink-soft">ilçe</p>
        </div>
      </div>

      <div class="mt-4"><IstanbulMap :districts="s.districts" :players="s.players" /></div>

      <PButton class="mt-6" block @click="again">Yeni oyun</PButton>
    </template>
    <p v-else class="mt-24 text-center font-bold text-ink-soft" role="status">Sonuç yükleniyor…</p>
  </main>
</template>
