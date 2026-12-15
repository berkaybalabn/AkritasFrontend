import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { api, ApiError } from '@/api/client'
import type { AbilityPayload, Answer, Difficulty, DistrictCode, GateCode, MatchState, Mode } from '@/types/api'

const POLL_MS = 1000

// Tüm bileşenlerin paylaştığı saat; geri sayımlar bununla yenilenir.
const tick = ref(Date.now())
let tickTimer: number | undefined
function ensureTick() {
  if (tickTimer === undefined) tickTimer = window.setInterval(() => (tick.value = Date.now()), 100)
}

export const useMatchStore = defineStore('match', () => {
  const state = ref<MatchState | null>(null)
  const offsetMs = ref(0) // sunucu saati - yerel saat
  const busy = ref(false)
  const error = ref<string | null>(null)
  const fatal = ref<ApiError | null>(null) // 403/404: bu maça erişilemiyor

  let currentId: string | null = null
  let pollTimer: number | undefined

  const serverNow = computed(() => tick.value + offsetMs.value)
  const players = computed(() => state.value?.players ?? [])
  const me = computed(() => players.value.find((p) => p.id === state.value?.you.player_id) ?? null)
  const opponent = computed(() => players.value.find((p) => p.id !== state.value?.you.player_id) ?? null)

  function remainingSeconds(iso: string | null | undefined): number {
    if (!iso) return 0
    return Math.max(0, (Date.parse(iso) - serverNow.value) / 1000)
  }

  function syncClock(serverTime: string) {
    offsetMs.value = Date.parse(serverTime) - Date.now()
  }

  function apply(s: MatchState) {
    syncClock(s.server_time)
    // Eski bir yanıt (yarış durumu) yeni durumun üzerine yazmasın.
    if (!state.value || state.value.id !== s.id || s.version >= state.value.version) state.value = s
  }

  function handleError(e: unknown) {
    if (e instanceof ApiError) {
      if (e.status === 403 || e.status === 404) {
        fatal.value = e
        detach()
      }
      error.value = e.message
    } else {
      error.value = 'Beklenmeyen bir hata oluştu.'
    }
  }

  async function pollOnce() {
    if (!currentId) return
    try {
      const r = await api.getState(currentId, state.value?.id === currentId ? state.value.version : undefined)
      if (r.changed) {
        const { changed: _changed, ...s } = r
        apply(s)
      } else syncClock(r.server_time)
      error.value = null
    } catch (e) {
      handleError(e)
    }
  }

  function loop(id: string) {
    pollTimer = window.setTimeout(async () => {
      if (currentId !== id) return
      await pollOnce()
      const status = state.value?.status
      if (currentId === id && status !== 'completed' && status !== 'cancelled') loop(id)
    }, POLL_MS)
  }

  function attach(id: string) {
    ensureTick()
    detach()
    currentId = id
    fatal.value = null
    error.value = null
    if (state.value?.id !== id) state.value = null
    void pollOnce().then(() => {
      const status = state.value?.status
      if (currentId === id && status !== 'completed' && status !== 'cancelled') loop(id)
    })
  }

  function detach() {
    currentId = null
    window.clearTimeout(pollTimer)
  }

  /** Eylem uç noktası çağırır; başarısızsa mesajı gösterir ve durumu yeniden eşitler. */
  async function act(fn: (id: string) => Promise<MatchState>): Promise<boolean> {
    if (!currentId || busy.value) return false
    busy.value = true
    try {
      apply(await fn(currentId))
      error.value = null
      return true
    } catch (e) {
      handleError(e)
      await pollOnce()
      return false
    } finally {
      busy.value = false
    }
  }

  async function create(mode: Mode, difficulty?: Difficulty) {
    const s = await api.createMatch(mode, difficulty)
    state.value = s
    syncClock(s.server_time)
    return s
  }

  async function join(code: string) {
    const s = await api.joinMatch(code.trim().toUpperCase())
    state.value = s
    syncClock(s.server_time)
    return s
  }

  const startTurn = (target?: DistrictCode | GateCode) => act((id) => api.startTurn(id, target))
  const submitAnswer = (turnId: string, answer: Answer) => act((id) => api.answer(id, turnId, answer))
  const useJoker = () => act((id) => api.useJoker(id))
  const activateAbility = (payload: AbilityPayload) => act((id) => api.activateAbility(id, payload))
  const claim = (code: DistrictCode) => act((id) => api.claim(id, code))
  const forfeit = (code: DistrictCode) => act((id) => api.forfeit(id, code))
  const leave = () => act((id) => api.leave(id))

  function reset() {
    detach()
    state.value = null
    error.value = null
    fatal.value = null
  }

  return {
    state, busy, error, fatal, serverNow, players, me, opponent,
    remainingSeconds, attach, detach, create, join, startTurn, submitAnswer, activateAbility, useJoker, claim, forfeit, leave, reset,
  }
})
