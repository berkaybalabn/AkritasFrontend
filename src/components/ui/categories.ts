import type { Category } from '@/types/api'

export const CATEGORY_META: Record<Category, { label: string; color: string }> = {
  general_knowledge: { label: 'Genel Kültür', color: 'var(--color-cat-general)' },
  chemistry: { label: 'Kimya', color: 'var(--color-cat-chemistry)' },
  closest_guess: { label: 'En Yakını Tahmin Et', color: 'var(--color-cat-closest)' },
  history: { label: 'Tarih', color: 'var(--color-cat-history)' },
  pop_culture: { label: 'Popüler Kültür', color: 'var(--color-cat-pop)' },
}
