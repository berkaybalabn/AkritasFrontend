import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api, TOKEN_KEY } from '@/api/client'

interface Session {
  id: string
  username: string
  avatar: string
  token: string
}

function load(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as Session | null
    return s?.token && s.id ? { ...s, avatar: s.avatar ?? 'yeniceri' } : null
  } catch {
    return null
  }
}

export const usePlayerStore = defineStore('player', () => {
  const session = ref<Session | null>(load())
  const isLoggedIn = computed(() => session.value !== null)
  const username = computed(() => session.value?.username ?? '')
  const avatar = computed(() => session.value?.avatar ?? 'yeniceri')

  function persist() {
    localStorage.setItem(TOKEN_KEY, JSON.stringify(session.value))
  }

  async function login(name: string, avatarKey: string) {
    const res = await api.guestLogin(name.trim(), avatarKey)
    session.value = { id: res.player_id, username: res.username, avatar: res.avatar, token: res.session_token }
    persist()
  }

  async function setAvatar(key: string) {
    const res = await api.updateMe({ avatar: key })
    if (session.value) session.value = { ...session.value, avatar: res.avatar }
    persist()
  }

  function logout() {
    session.value = null
    localStorage.removeItem(TOKEN_KEY)
  }

  return { session, isLoggedIn, username, avatar, login, setAvatar, logout }
})
