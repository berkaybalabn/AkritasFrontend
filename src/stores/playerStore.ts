import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api, TOKEN_KEY } from '@/api/client'

interface Session {
  id: string
  username: string
  token: string
}

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as Session | null
    return s?.token && s.id ? s : null
  } catch {
    return null
  }
}

export const usePlayerStore = defineStore('player', () => {
  const session = ref<Session | null>(load())
  const isLoggedIn = computed(() => session.value !== null)
  const username = computed(() => session.value?.username ?? '')

  async function login(name: string) {
    const res = await api.guestLogin(name.trim())
    session.value = { id: res.player_id, username: res.username, token: res.session_token }
    localStorage.setItem(TOKEN_KEY, JSON.stringify(session.value))
  }

  function logout() {
    session.value = null
    localStorage.removeItem(TOKEN_KEY)
  }

  return { session, isLoggedIn, username, login, logout }
})
