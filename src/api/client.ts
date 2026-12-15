import type {
  AbilityPayload,
  GateCode,
  Answer,
  Difficulty,
  DistrictCode,
  GuestLogin,
  MatchState,
  Mode,
  StateResponse,
} from '@/types/api'

const BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '')
export const TOKEN_KEY = 'akritas.session'

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message)
  }
}

let onUnauthorized: () => void = () => {}
export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn
}

function readToken(): string | null {
  try {
    return (JSON.parse(localStorage.getItem(TOKEN_KEY) ?? 'null') as { token?: string } | null)?.token ?? null
  } catch {
    return null
  }
}

async function request<T>(method: 'GET' | 'POST' | 'PATCH', path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const token = readToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError(0, 'network', 'Sunucuya ulaşılamıyor. İnternet bağlantını kontrol et.')
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const err = data?.error
    if (res.status === 401 && token) onUnauthorized()
    throw new ApiError(res.status, err?.code ?? 'error', err?.message ?? 'Bir şeyler ters gitti.')
  }
  return data as T
}

const m = (id: string) => `/matches/${id}`

export const api = {
  guestLogin: (username: string, avatar: string) => request<GuestLogin>('POST', '/players/guest/', { username, avatar }),
  updateMe: (patch: { username?: string; avatar?: string }) =>
    request<{ player_id: string; username: string; avatar: string }>('PATCH', '/players/me/', patch),
  createMatch: (mode: Mode, difficulty?: Difficulty) =>
    request<MatchState>('POST', '/matches/', { mode, ...(difficulty ? { difficulty } : {}) }),
  joinMatch: (roomCode: string) => request<MatchState>('POST', `/matches/${encodeURIComponent(roomCode)}/join/`),
  getState: (id: string, since?: number) =>
    request<StateResponse>('GET', `${m(id)}/state/${since !== undefined ? `?since=${since}` : ''}`),
  startTurn: (id: string, target?: DistrictCode | GateCode) =>
    request<MatchState>('POST', `${m(id)}/turns/start/`, target ? { target_district_code: target } : {}),
  answer: (id: string, turnId: string, answer: Answer) =>
    request<MatchState>('POST', `${m(id)}/turns/${turnId}/answer/`, answer),
  claim: (id: string, code: DistrictCode) =>
    request<MatchState>('POST', `${m(id)}/districts/claim/`, { district_code: code }),
  forfeit: (id: string, code: DistrictCode) =>
    request<MatchState>('POST', `${m(id)}/districts/forfeit/`, { district_code: code }),
  useJoker: (id: string) => request<MatchState>('POST', `${m(id)}/joker/`),
  activateAbility: (id: string, payload: AbilityPayload) => request<MatchState>('POST', `${m(id)}/abilities/activate/`, payload),
  leave: (id: string) => request<MatchState>('POST', `${m(id)}/leave/`),
}
