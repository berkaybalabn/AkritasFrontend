export interface Avatar {
  key: string
  label: string
  emoji: string
}

/** Seçilebilir piyon karakterleri (anahtarlar backend'deki AVATARS ile aynı olmalı). */
export const AVATARS: Avatar[] = [
  { key: 'akrita', label: 'Akrita', emoji: '🛡️' },
  { key: 'kedi', label: 'Kedi', emoji: '🐱' },
  { key: 'simit', label: 'Simit', emoji: '🥯' },
  { key: 'vapur', label: 'Vapur', emoji: '⛴️' },
  { key: 'lale', label: 'Lale', emoji: '🌷' },
  { key: 'marti', label: 'Martı', emoji: '🐦' },
  { key: 'kule', label: 'Kule', emoji: '🗼' },
  { key: 'cay', label: 'Çay', emoji: '🫖' },
]

const BOT: Avatar = { key: 'bot', label: 'Bot', emoji: '🤖' }

export function avatarOf(key: string | undefined | null): Avatar {
  if (key === 'bot') return BOT
  return AVATARS.find((a) => a.key === key) ?? AVATARS[0]!
}
