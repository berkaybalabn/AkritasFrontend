<script setup lang="ts">
import { computed } from 'vue'
import { avatarOf, colorOfAvatar } from '@/data/avatars'

/**
 * Osmanlı birliklerinden esinlenen karakter piyonları. Gövde rengi karakterin (ya da çakışmada oyuncunun) rengidir; başlık ve eşya karaktere özgüdür.
 * Hem HTML içinde hem harita SVG'sinin içinde kullanılır (`x/y/width/height` verilirse iç içe svg olarak konumlanır).
 */
const props = defineProps<{ avatar: string; color?: string }>()
const key = computed(() => avatarOf(props.avatar).key)
const body = computed(() => props.color ?? colorOfAvatar(props.avatar))
</script>

<template>
  <svg viewBox="0 0 48 64" role="img" :aria-label="avatarOf(avatar).label" overflow="visible" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="24" cy="60.5" rx="16" ry="3.4" fill="#2b2d42" opacity="0.22" />

    <!-- Arkada kalan eşyalar -->
    <g v-if="key === 'sipahi'">
      <line x1="43" y1="9" x2="43" y2="61" stroke="#6b4423" stroke-width="2.2" />
      <path d="M43 9 L35.5 12 L43 15 Z" fill="#C0392B" stroke="#2b2d42" stroke-width="1" />
      <path d="M43 3 L45 9 L41 9 Z" fill="#cfd6df" stroke="#2b2d42" stroke-width="1" />
    </g>
    <g v-if="key === 'akinci'">
      <path d="M8 33 Q-2 47 8 61" fill="none" stroke="#6b4423" stroke-width="2.6" />
      <line x1="8" y1="33" x2="8" y2="61" stroke="#e8e2d6" stroke-width="0.9" />
    </g>
    <g v-if="key === 'lagimci'">
      <line x1="43" y1="62" x2="39" y2="33" stroke="#6b4423" stroke-width="2.4" />
    </g>

    <!-- Gövde -->
    <path d="M9 58 C9 43 14 35 24 35 C34 35 39 43 39 58 Z" :fill="body" stroke="#2b2d42" stroke-width="1.7" />
    <path d="M10.5 50 Q24 54 37.5 50" fill="none" stroke="#2b2d42" stroke-opacity="0.35" stroke-width="2" />

    <!-- Şeyhülislam: sakal gövdenin önünde -->
    <g v-if="key === 'seyhulislam'">
      <path d="M27 48.2 A5 5 0 1 0 27 55.8 A3.9 3.9 0 1 1 27 48.2 Z" fill="#F4B942" stroke="#2b2d42" stroke-width="0.9" />
    </g>
    <!-- Kazasker: adalet terazisi -->
    <g v-if="key === 'kazasker'" stroke="#2b2d42" stroke-width="1.3" fill="none">
      <line x1="24" y1="43" x2="24" y2="57" />
      <line x1="15" y1="45.5" x2="33" y2="45.5" />
      <path d="M15 45.5 L11.5 51 M15 45.5 L18.5 51 M33 45.5 L29.5 51 M33 45.5 L36.5 51" />
      <path d="M10.5 51 Q15 55.5 19.5 51 Z M28.5 51 Q33 55.5 37.5 51 Z" fill="#F4B942" />
    </g>
    <!-- Mehter: davul -->
    <g v-if="key === 'mehter'">
      <ellipse cx="24" cy="49" rx="9.5" ry="6.5" fill="#F4B942" stroke="#2b2d42" stroke-width="1.4" />
      <path d="M16.5 46 L21.5 54 M21 43.5 L27 55 M27 43 L31.5 52" fill="none" stroke="#C0392B" stroke-width="1.5" />
      <path d="M12 40 L19 46 M36 40 L29 46" stroke="#6b4423" stroke-width="1.8" />
    </g>
    <!-- Topçu: top -->
    <g v-if="key === 'topcu'">
      <path d="M25 49 L46 43 L47.5 48.5 L26.5 55 Z" fill="#4a4f57" stroke="#2b2d42" stroke-width="1.4" />
      <circle cx="31" cy="56.5" r="4.6" fill="#8d6e47" stroke="#2b2d42" stroke-width="1.3" />
      <path d="M31 52 V61 M26.5 56.5 H35.5" stroke="#2b2d42" stroke-width="0.9" />
    </g>
    <!-- Bot / Bizans akritası: yuvarlak kalkan -->
    <g v-if="key === 'bot'">
      <circle cx="15" cy="50" r="10" fill="#E9B949" stroke="#2b2d42" stroke-width="1.6" />
      <path d="M13.2 41 h3.6 v7.2 h7.2 v3.6 h-7.2 v7.2 h-3.6 v-7.2 h-7.2 v-3.6 h7.2 Z" fill="#B03A2E" stroke="#2b2d42" stroke-width="0.8" />
    </g>
    <!-- Kazasker: ferman -->
    <g v-if="key === 'kazasker'">
      <rect x="36" y="44" width="8" height="13" rx="3" fill="#FFF3D6" stroke="#2b2d42" stroke-width="1.3" />
      <circle cx="40" cy="55" r="1.8" fill="#C0392B" />
    </g>

    <!-- Baş -->
    <circle cx="24" cy="25" r="9.5" fill="#F3C9A0" stroke="#2b2d42" stroke-width="1.7" />
    <g v-if="key !== 'seyhulislam'" fill="#2b2d42">
      <circle cx="20.3" cy="25" r="1.15" />
      <circle cx="27.7" cy="25" r="1.15" />
    </g>

    <!-- Yeniçeri: bıyık, börk, kaşıklık -->
    <g v-if="key === 'yeniceri'">
      <path d="M18.5 29.4 Q24 26.8 29.5 29.4 Q27 32.2 24 30.6 Q21 32.2 18.5 29.4Z" fill="#3b2a20" />
      <path d="M31 8 Q43 12 41 31 L36 23 Q38 15 31 13 Z" fill="#f5f5f5" stroke="#2b2d42" stroke-width="1.3" />
      <path d="M15.5 21.5 L17.5 5 Q24 0.5 30.5 5 L32.5 21.5 Z" fill="#fff" stroke="#2b2d42" stroke-width="1.7" />
      <rect x="15.6" y="17.6" width="16.8" height="3.8" fill="#F4B942" stroke="#2b2d42" stroke-width="1" />
      <ellipse cx="24" cy="12" rx="2.1" ry="3.4" fill="#F4B942" stroke="#2b2d42" stroke-width="1" />
    </g>

    <!-- Tımarlı sipahi: kızıl kalpak, sarık, sorguç -->
    <g v-if="key === 'sipahi'">
      <path d="M18.5 29.4 Q24 26.6 29.5 29.4 Q27 32 24 30.6 Q21 32 18.5 29.4Z" fill="#3b2a20" />
      <path d="M16 21 Q15.5 6.5 24 5.5 Q32.5 6.5 32 21 Z" fill="#C0392B" stroke="#2b2d42" stroke-width="1.7" />
      <path d="M14.5 21.5 Q24 14.5 33.5 21.5 L33 25 Q24 18.5 15 25 Z" fill="#fff" stroke="#2b2d42" stroke-width="1.4" />
      <path d="M24 6 Q21.5 -2 28.5 -3.5 Q26 1.5 25.5 6 Z" fill="#F4B942" stroke="#2b2d42" stroke-width="1" />
    </g>

    <!-- Lağımcı: demir miğfer ve kandil -->
    <g v-if="key === 'lagimci'">
      <path d="M19 29.8 Q24 32.4 29 29.8" fill="none" stroke="#2b2d42" stroke-width="1.3" />
      <circle cx="19" cy="28" r="1.8" fill="#6b5b4b" opacity="0.45" />
      <circle cx="29.5" cy="27.5" r="1.8" fill="#6b5b4b" opacity="0.45" />
      <path d="M14.5 24 Q14.5 7.5 24 7.5 Q33.5 7.5 33.5 24 Z" fill="#7f8c9b" stroke="#2b2d42" stroke-width="1.7" />
      <rect x="12.5" y="22" width="23" height="3.4" rx="1.7" fill="#5d6b7a" stroke="#2b2d42" stroke-width="1.3" />
      <circle cx="24" cy="15" r="3.4" fill="#FFD166" stroke="#2b2d42" stroke-width="1.2" />
      <path d="M43.5 33 L36 34 Q40 27 50 33" fill="none" stroke="#4a4f57" stroke-width="3" />
    </g>

    <!-- Akıncı: kalpak, uzun bıyık -->
    <g v-if="key === 'akinci'">
      <path d="M18 28.8 Q24 26.6 30 28.8 Q27 31 24 30 Q21 31 18 28.8Z" fill="#3b2a20" />
      <path d="M19 29 Q15.5 31 16.5 36 M29 29 Q32.5 31 31.5 36" fill="none" stroke="#3b2a20" stroke-width="1.7" />
      <path d="M14.5 22 Q13 3.5 24 3 Q35 3.5 33.5 22 Q24 18 14.5 22Z" fill="#6b4a2f" stroke="#2b2d42" stroke-width="1.7" />
      <g fill="#8a6a49"><circle cx="19" cy="10" r="1.3" /><circle cx="26" cy="7.5" r="1.3" /><circle cx="29.5" cy="14" r="1.3" /><circle cx="21" cy="16" r="1.3" /></g>
      <path d="M19.5 6.5 Q24 0.5 28.5 6.5 Q24 8.5 19.5 6.5Z" fill="#C0392B" stroke="#2b2d42" stroke-width="1" />
    </g>

    <!-- Topçu: uzun kırmızı külah -->
    <g v-if="key === 'topcu'">
      <path d="M18.5 29.4 Q24 26.8 29.5 29.4 Q27 32 24 30.6 Q21 32 18.5 29.4Z" fill="#3b2a20" />
      <path d="M16 22 L18.2 3.5 L29.8 3.5 L32 22 Z" fill="#B03A2E" stroke="#2b2d42" stroke-width="1.7" />
      <rect x="16.2" y="17.6" width="15.6" height="4.4" fill="#2b2d42" />
      <path d="M29.8 4 L35 11" stroke="#F4B942" stroke-width="1.6" fill="none" /><circle cx="35.5" cy="12" r="1.6" fill="#F4B942" />
    </g>

    <!-- Mehter: kızıl külah, sarık, hilal -->
    <g v-if="key === 'mehter'">
      <path d="M18.5 29.4 Q24 26.8 29.5 29.4 Q27 32 24 30.6 Q21 32 18.5 29.4Z" fill="#3b2a20" />
      <path d="M17 22 Q18 5 24 3 Q30 5 31 22 Z" fill="#C0392B" stroke="#2b2d42" stroke-width="1.7" />
      <path d="M15.5 22 Q24 16.5 32.5 22 L32 25.5 Q24 20.5 16 25.5 Z" fill="#fff" stroke="#2b2d42" stroke-width="1.4" />
      <path d="M25.5 -2.5 A3 3 0 1 0 25.5 3 A2.3 2.3 0 1 1 25.5 -2.5 Z" fill="#F4B942" stroke="#2b2d42" stroke-width="0.8" />
    </g>

    <!-- Şeyhülislam: büyük sarık, beyaz sakal -->
    <g v-if="key === 'seyhulislam'">
      <path d="M13.5 28 Q14 46 24 48.5 Q34 46 34.5 28 Q29.5 34.5 24 33.5 Q18.5 34.5 13.5 28 Z" fill="#EFEFEF" stroke="#2b2d42" stroke-width="1.4" />
      <path d="M17.5 21.6 Q20.3 20 22.3 21.8 M25.7 21.8 Q27.7 20 30.5 21.6" fill="none" stroke="#9aa0ad" stroke-width="1.5" />
      <circle cx="20.3" cy="25" r="1.1" fill="#2b2d42" /><circle cx="27.7" cy="25" r="1.1" fill="#2b2d42" />
      <ellipse cx="24" cy="14.5" rx="14.5" ry="9.2" fill="#fff" stroke="#2b2d42" stroke-width="1.7" />
      <path d="M10.5 15.5 Q24 7.5 37.5 15.5 M12 20 Q24 12 36 20" fill="none" stroke="#2b2d42" stroke-width="1" />
      <ellipse cx="24" cy="8.4" rx="6.6" ry="3.8" fill="#f1f1f1" stroke="#2b2d42" stroke-width="1.2" />
    </g>

    <!-- Kazasker: kavuk, kısa sakal -->
    <g v-if="key === 'kazasker'">
      <path d="M17 29 Q18 38 24 39.5 Q30 38 31 29 Q27 32.5 24 31.8 Q21 32.5 17 29Z" fill="#5b4636" stroke="#2b2d42" stroke-width="1.2" />
      <path d="M15.5 21.5 L16.5 3 Q24 0 31.5 3 L32.5 21.5 Z" fill="#8A2F45" stroke="#2b2d42" stroke-width="1.7" />
      <path d="M14.5 21.5 Q24 15.5 33.5 21.5 L33 25 Q24 19.5 15 25 Z" fill="#fff" stroke="#2b2d42" stroke-width="1.4" />
      <circle cx="24" cy="11" r="2.4" fill="#F4B942" stroke="#2b2d42" stroke-width="1" />
    </g>

    <!-- Bot: Bizans akritası, miğfer ve kızıl sorguç -->
    <g v-if="key === 'bot'">
      <path d="M14.5 24 Q14.5 7 24 7 Q33.5 7 33.5 24 Z" fill="#B0B7C3" stroke="#2b2d42" stroke-width="1.7" />
      <rect x="23" y="12" width="2" height="12" fill="#8d99ae" />
      <path d="M19.5 8 Q24 -2.5 28.5 8 Z" fill="#C0392B" stroke="#2b2d42" stroke-width="1.2" />
      <path d="M21 30 Q24 31.5 27 30" fill="none" stroke="#2b2d42" stroke-width="1.2" />
    </g>
  </svg>
</template>
