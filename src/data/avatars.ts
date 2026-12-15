export interface Avatar {
  key: string
  label: string
  /** Kısa tanım (seçici altında ipucu olarak) */
  about: string
}

/** Seçilebilir piyon karakterleri (anahtarlar backend'deki AVATARS ile aynı olmalı). */
export const AVATARS: Avatar[] = [
  { key: 'yeniceri', label: 'Yeniçeri', about: 'Devletin kapıkulu piyadesi' },
  { key: 'sipahi', label: 'Tımarlı Sipahi', about: 'Tımar sahibi atlı asker' },
  { key: 'lagimci', label: 'Lağımcı', about: 'Kale surlarını altından yıkan sıhhiyeci' },
  { key: 'akinci', label: 'Akıncı', about: 'Seferin öncüsü, hafif süvari' },
  { key: 'topcu', label: 'Topçu', about: 'Kuşatmaların gürleyen sesi' },
  { key: 'mehter', label: 'Mehter', about: 'Orduyu coşturan askeri bando' },
  { key: 'seyhulislam', label: 'Şeyhülislam', about: 'İlmiye başı, dini temsil eder' },
  { key: 'kazasker', label: 'Kazasker', about: 'Ordu kadısı, hukuku temsil eder' },
]

/** Her karakterin kendi rengi: piyon gövdesi ve ele geçirdiği ilçeler bu renkle boyanır. */
export const AVATAR_COLORS: Record<string, string> = {
  yeniceri: '#EF7B7B', // kırmızı
  sipahi: '#F2C14E', // altın
  lagimci: '#B58863', // toprak
  akinci: '#5B8DEF', // mavi
  topcu: '#8D99AE', // çelik
  mehter: '#C084FC', // mor
  seyhulislam: '#4CC9A0', // yeşil
  kazasker: '#E879A8', // pembe
  bot: '#64DFDF',
}
/** İki oyuncu aynı karakteri seçerse ikincisine verilecek yedek renkler. */
const FALLBACK_COLORS = ['#FF9F43', '#6BCB77', '#4D96FF', '#FF6B6B']

export function colorOfAvatar(key: string | undefined | null): string {
  return AVATAR_COLORS[key ?? ''] ?? '#8D99AE'
}

/** Oyuncu id -> renk. Aynı karakter seçildiyse ikinci oyuncuya yedek renk verilir. */
export function playerColors(players: { id: string; avatar: string; slot: number }[]): Record<string, string> {
  const out: Record<string, string> = {}
  const used = new Set<string>()
  for (const p of [...players].sort((a, b) => a.slot - b.slot)) {
    let c = colorOfAvatar(p.avatar)
    if (used.has(c)) c = FALLBACK_COLORS.find((f) => !used.has(f)) ?? c
    used.add(c)
    out[p.id] = c
  }
  return out
}

const BOT: Avatar = { key: 'bot', label: 'Akritas Bot', about: 'Bizans sınır muhafızı' }

export function avatarOf(key: string | undefined | null): Avatar {
  if (key === 'bot') return BOT
  return AVATARS.find((a) => a.key === key) ?? AVATARS[0]!
}
