<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { usePlayerStore } from '@/stores/playerStore'
import { useMatchStore } from '@/stores/matchStore'
import { ApiError } from '@/api/client'
import type { Difficulty } from '@/types/api'
import PButton from '@/components/ui/PButton.vue'
import PawnToken from '@/components/ui/PawnToken.vue'
import AvatarPicker from '@/components/ui/AvatarPicker.vue'

const player = usePlayerStore()
const match = useMatchStore()
const router = useRouter()

const difficulty = ref<Difficulty>('normal')
const code = ref('')
const error = ref('')
const loading = ref<'bot' | 'room' | 'join' | null>(null)
const picking = ref(false)

async function chooseAvatar(key: string) {
  try {
    await player.setAvatar(key)
    picking.value = false
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Piyon değiştirilemedi.'
  }
}

const levels: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'Kolay' },
  { value: 'normal', label: 'Normal' },
  { value: 'hard', label: 'Zor' },
]

async function run(kind: 'bot' | 'room' | 'join', fn: () => Promise<{ id: string; status: string }>) {
  loading.value = kind
  error.value = ''
  try {
    match.reset()
    const s = await fn()
    await router.push({ name: s.status === 'waiting' ? 'lobby' : 'game', params: { id: s.id } })
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Bir şeyler ters gitti.'
  } finally {
    loading.value = null
  }
}

const playBot = () => run('bot', () => match.create('bot', difficulty.value))
const createRoom = () => run('room', () => match.create('pvp'))
const joinRoom = () => {
  if (code.value.trim().length !== 6) {
    error.value = 'Oda kodu 6 haneli olmalı.'
    return
  }
  return run('join', () => match.join(code.value))
}
function switchUser() {
  player.logout()
  void router.replace({ name: 'login' })
}
</script>

<template>
  <main class="mx-auto min-h-dvh max-w-md px-5 py-8">
    <header class="mb-6 flex items-center justify-between">
      <div class="flex items-center gap-3">
        <button class="rounded-2xl bg-surface p-2 shadow-soft transition active:scale-95" aria-label="Piyonunu değiştir" :aria-expanded="picking" @click="picking = !picking">
          <PawnToken :avatar="player.avatar" :slot-no="1" class="h-14 w-[42px]" />
        </button>
        <div>
          <p class="text-sm font-bold text-ink-soft">Hoş geldin</p>
          <h1 class="text-2xl font-black">{{ player.username }}</h1>
        </div>
      </div>
      <button class="rounded-xl px-3 py-2 text-sm font-bold text-ink-soft hover:bg-ink/5" @click="switchUser">Adı değiştir</button>
    </header>

    <section v-if="picking" class="mb-4 rounded-card bg-surface p-4 shadow-soft">
      <p class="mb-2 text-sm font-extrabold">Piyonunu seç</p>
      <AvatarPicker :model-value="player.avatar" @update:model-value="chooseAvatar" />
    </section>

    <p v-if="error" class="mb-4 rounded-2xl bg-p1/25 px-4 py-3 text-sm font-bold" role="alert">{{ error }}</p>

    <section class="mb-4 rounded-card bg-surface p-5 shadow-soft">
      <h2 class="text-lg font-black">Bilgisayara karşı</h2>
      <p class="mt-1 text-sm font-semibold text-ink-soft">Hemen başla, rakip beklemene gerek yok.</p>
      <div class="mt-4 grid grid-cols-3 gap-2" role="radiogroup" aria-label="Zorluk">
        <button
          v-for="l in levels"
          :key="l.value"
          role="radio"
          :aria-checked="difficulty === l.value"
          class="min-h-11 rounded-xl border-2 text-sm font-extrabold transition"
          :class="difficulty === l.value ? 'border-ink bg-ink text-cream' : 'border-line bg-cream hover:border-ink/30'"
          @click="difficulty = l.value"
        >
          {{ l.label }}
        </button>
      </div>
      <PButton class="mt-4" block variant="p1" :loading="loading !== null" @click="playBot">{{ loading === 'bot' ? 'Hazırlanıyor…' : 'Oyna' }}</PButton>
    </section>

    <section class="mb-4 rounded-card bg-surface p-5 shadow-soft">
      <h2 class="text-lg font-black">Arkadaşınla oyna</h2>
      <PButton class="mt-3" block variant="p2" :loading="loading !== null" @click="createRoom">{{ loading === 'room' ? 'Oda kuruluyor…' : 'Oda kur' }}</PButton>
      <div class="my-4 flex items-center gap-3 text-xs font-bold text-ink-soft"><span class="h-px flex-1 bg-line" />veya<span class="h-px flex-1 bg-line" /></div>
      <form class="flex gap-2" @submit.prevent="joinRoom">
        <label class="sr-only" for="room">Oda kodu</label>
        <input
          id="room"
          v-model="code"
          maxlength="6"
          autocomplete="off"
          autocapitalize="characters"
          placeholder="ODA KODU"
          class="min-h-12 min-w-0 flex-1 rounded-2xl border-2 border-line bg-cream px-4 text-center text-lg font-black uppercase tracking-[0.3em] outline-none placeholder:text-sm placeholder:tracking-normal focus:border-ink"
        />
        <PButton variant="secondary" :loading="loading !== null">Katıl</PButton>
      </form>
    </section>

    <details class="rounded-card bg-surface/70 p-5 text-sm font-semibold leading-relaxed text-ink-soft">
      <summary class="cursor-pointer font-extrabold text-ink">Nasıl oynanır?</summary>
      <ol class="mt-3 list-decimal space-y-1.5 pl-5">
        <li>Her soru için 15 saniyen var.</li>
        <li><b class="text-ink">Fetih:</b> Doğru bilirsen boş bir ilçeyi alırsın.</li>
        <li><b class="text-ink">Meydan okuma:</b> Tüm ilçeler alınınca rakibin bir ilçesine meydan okursun. Bilirsen ilçe senin olur, bilemezsen kendi ilçelerinden birini rakibe verirsin.</li>
        <li>Maç 5 dakika sürer. Süre bitince daha çok ilçesi olan kazanır.</li>
      </ol>
    </details>
  </main>
</template>
