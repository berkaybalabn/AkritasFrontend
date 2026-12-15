<script setup lang="ts">
/** Kutlama konfetisi: saf CSS, kısa ömürlü. `big` ile daha yoğun. */
const props = withDefaults(defineProps<{ big?: boolean }>(), { big: false })
const COLORS = ['#ff5ca8', '#ffcf33', '#2ed8e0', '#6c4cff', '#19c37d', '#ff8a5c']
const n = props.big ? 70 : 34
const pieces = Array.from({ length: n }, (_, i) => ({
  left: Math.random() * 100,
  delay: Math.random() * (props.big ? 0.9 : 0.35),
  dur: 1.4 + Math.random() * 1.4,
  size: 7 + Math.random() * 8,
  drift: (Math.random() - 0.5) * 220,
  rot: Math.random() * 720 - 360,
  color: COLORS[i % COLORS.length],
  round: Math.random() > 0.55,
}))
</script>

<template>
  <div class="pointer-events-none fixed inset-0 z-[60] overflow-hidden" aria-hidden="true">
    <span
      v-for="(p, i) in pieces"
      :key="i"
      class="piece"
      :style="{
        left: `${p.left}%`,
        width: `${p.size}px`,
        height: `${p.size * (p.round ? 1 : 1.7)}px`,
        background: p.color,
        borderRadius: p.round ? '50%' : '2px',
        animationDelay: `${p.delay}s`,
        animationDuration: `${p.dur}s`,
        '--drift': `${p.drift}px`,
        '--rot': `${p.rot}deg`,
      }"
    />
  </div>
</template>

<style scoped>
.piece {
  position: absolute;
  top: -5vh;
  opacity: 0;
  animation-name: fall;
  animation-timing-function: cubic-bezier(0.3, 0.6, 0.5, 1);
  animation-fill-mode: forwards;
}
@keyframes fall {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(0);
  }
  100% {
    opacity: 0;
    transform: translate(var(--drift), 105vh) rotate(var(--rot));
  }
}
</style>
