<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { usePlayerStore } from '@/stores/playerStore'
import { ApiError } from '@/api/client'
import PButton from '@/components/ui/PButton.vue'
import AvatarPicker from '@/components/ui/AvatarPicker.vue'
import { AVATARS } from '@/data/avatars'

const player = usePlayerStore()
const router = useRouter()
const route = useRoute()
const name = ref('')
const avatar = ref(AVATARS[Math.floor(Math.random() * AVATARS.length)]!.key)
const error = ref('')
const loading = ref(false)

async function submit() {
  const value = name.value.trim()
  if (value.length < 2 || value.length > 20) {
    error.value = 'Kullanıcı adı 2–20 karakter olmalı.'
    return
  }
  loading.value = true
  error.value = ''
  try {
    await player.login(value, avatar.value)
    const next = typeof route.query.next === 'string' && route.query.next.startsWith('/') ? route.query.next : '/'
    await router.replace(next)
  } catch (e) {
    error.value = e instanceof ApiError ? e.message : 'Giriş yapılamadı.'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
    <div class="mb-8 text-center">
      <div class="mx-auto mb-5 grid size-20 place-items-center rounded-[1.6rem] bg-p1 text-5xl font-black text-white shadow-soft">A</div>
      <h1 class="text-4xl font-black tracking-tight">Akritas</h1>
      <p class="mt-2 font-semibold text-ink-soft">İstanbul'un 7 ilçesini bilgiyle fethet.</p>
    </div>

    <form class="rounded-card bg-surface p-5 shadow-soft" @submit.prevent="submit">
      <label for="username" class="mb-2 block text-sm font-extrabold">Kullanıcı adın</label>
      <input
        id="username"
        v-model="name"
        maxlength="20"
        autocomplete="nickname"
        autofocus
        placeholder="Örn. Akrita"
        class="min-h-13 w-full rounded-2xl border-2 border-line bg-cream px-4 text-lg font-bold outline-none focus:border-ink"
      />
      <p class="mb-2 mt-5 text-sm font-extrabold">Piyonunu seç</p>
      <AvatarPicker v-model="avatar" />
      <p v-if="error" class="mt-2 text-sm font-bold text-red-600" role="alert">{{ error }}</p>
      <PButton class="mt-4" block :loading="loading">{{ loading ? 'Giriliyor…' : 'Oyuna başla' }}</PButton>
      <p class="mt-3 text-center text-xs font-semibold text-ink-soft">Kayıt, şifre ya da e-posta yok.</p>
    </form>
  </main>
</template>
