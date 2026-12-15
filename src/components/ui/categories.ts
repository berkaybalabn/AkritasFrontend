import type { Category } from '@/types/api'

export const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  general_knowledge: { label: 'Genel Kültür', color: 'var(--color-cat-general)' },
  chemistry: { label: 'Kimya', color: 'var(--color-cat-chemistry)' },
  closest_guess: { label: 'En Yakını Tahmin Et', color: 'var(--color-cat-closest)' },
  history: { label: 'Tarih', color: 'var(--color-cat-history)' },
  pop_culture: { label: 'Kültür & Sanat', color: 'var(--color-cat-pop)' },
}

/** Mehter yeteneği altında kategori gizlidir. */
export const HIDDEN_META = { label: 'Gizli kategori', color: '#d9d6e6' }
export const categoryMeta = (c: Category | null | undefined) => (c ? CATEGORY_META[c] : HIDDEN_META)
