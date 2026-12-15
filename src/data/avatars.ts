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

const BOT: Avatar = { key: 'bot', label: 'Akritas Bot', about: 'Bizans sınır muhafızı' }

export function avatarOf(key: string | undefined | null): Avatar {
  if (key === 'bot') return BOT
  return AVATARS.find((a) => a.key === key) ?? AVATARS[0]!
}
