export type Phase = 'waiting' | 'conquest' | 'challenge' | 'capital_siege' | 'finished'
export type Status = 'waiting' | 'in_progress' | 'completed' | 'cancelled'
export type Step = 'idle' | 'answering' | 'selecting'
export type Mode = 'pvp' | 'bot'
export type Difficulty = 'easy' | 'normal' | 'hard'
export type Category = 'general_knowledge' | 'chemistry' | 'closest_guess' | 'history' | 'pop_culture'
export type DistrictCode = 'fatih' | 'bakirkoy' | 'beyoglu' | 'sisli' | 'besiktas' | 'uskudar' | 'kadikoy'

export interface PublicQuestion {
  id: string
  category: Category | null
  type: 'multiple_choice' | 'numeric_guess'
  /** Mehter yeteneği altında soru sürerken gizlidir */
  prompt: string
  unit_label: string | null
  options?: string[]
}

export interface PlayerInfo {
  id: string
  username: string
  is_bot: boolean
  avatar: string
  slot: 1 | 2
  district_count: number
  /** Piyonun yeteneği (avatar anahtarı) ve kullanılıp kullanılmadığı */
  ability: string | null
  ability_used: boolean
  gates_breached: number
}

export interface DistrictInfo {
  code: DistrictCode
  name: string
  side: string
  owner_id: string | null
  neighbors: DistrictCode[]
  fortified: boolean
  locked_until_turn: number | null
}

export type GateCode = 'yedikule' | 'samatya' | 'balat' | 'eminonu' | 'sultanahmet'
export interface GateInfo {
  code: GateCode
  name: string
  order: number
  is_breached: boolean
}

export interface JokerView {
  used: boolean
  usable: boolean
  reason: string | null
  hint: { removed_options: number[] | null; range: [number, number] | null } | null
}

export interface AbilityView {
  key: string
  name: string
  description: string
  needs: 'own_district' | 'category' | null
  used: boolean
  usable: boolean
  reason: string | null
}

export interface AbilityPayload {
  target_district_code?: DistrictCode
  chosen_category?: Category
}

export interface Answer {
  option_index?: number
  numeric_value?: number
}

export interface ActiveTurn {
  id: string
  turn_number: number
  attacker_id: string
  defender_id: string | null
  target_district_code: DistrictCode | null
  question: PublicQuestion
  started_at: string
  deadline: string
  must_answer: boolean
  you_answered: boolean
  target_gate_code: GateCode | null
  stage: number
  stages: number
  time_limit_seconds: number
  ability: string
  duel: boolean
  category_hidden: boolean
  difficulty: number
}

export interface RevealedTurn {
  id: string
  turn_number: number
  attacker_id: string
  defender_id: string | null
  target_district_code: DistrictCode | null
  question: PublicQuestion
  correct_answer: Answer
  attacker_answer: Answer | null
  defender_answer: Answer | null
  attacker_won: boolean | null
  transferred_district_code: DistrictCode | null
  target_gate_code: GateCode | null
  stage: number
  stages: number
  ability: string
  defense_ability: string
  duel: boolean
  extra_penalty: number
}

export interface PendingSelection {
  kind: 'claim' | 'forfeit' | 'retake'
  player_id: string
  turn_id: string
  deadline: string | null
}

export interface MatchResult {
  winner_id: string | null
  is_draw: boolean
  reason: 'time_up' | 'all_conquered' | 'capital_conquered' | 'forfeit' | 'disconnect' | 'expired' | 'cancelled'
}

export interface MatchState {
  id: string
  room_code: string
  mode: Mode
  bot_difficulty: Difficulty | null
  version: number
  server_time: string
  status: Status
  phase: Phase
  step: Step
  you: { player_id: string; slot: 1 | 2 }
  players: PlayerInfo[]
  districts: DistrictInfo[]
  current_turn_player_id: string | null
  is_my_turn: boolean
  match_ends_at: string | null
  match_remaining_seconds: number | null
  step_deadline: string | null
  step_remaining_seconds: number | null
  turn_count: number
  /** Meydan okunabilecek (komşu, kilitsiz) rakip ilçeler; yalnızca sıra sendeyken dolu */
  attackable: DistrictCode[]
  joker: JokerView
  ability: AbilityView | null
  effects: { armed_by: string | null; armed_ability: string | null; mehter_target: string | null; akinci_chain: string | null }
  gates: { defender_id: string; gates: GateInfo[] }[]
  siege: { attacker_id: string; defender_id: string } | null
  active_turn: ActiveTurn | null
  pending_selection: PendingSelection | null
  last_turn: RevealedTurn | null
  result: MatchResult | null
}

export type StateResponse = ({ changed: true } & MatchState) | { changed: false; version: number; server_time: string }

export interface GuestLogin {
  player_id: string
  username: string
  avatar: string
  session_token: string
}
