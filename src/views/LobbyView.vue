<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMatchStore } from '@/stores/matchStore'
import PButton from '@/components/ui/PButton.vue'

const route = useRoute()
const router = useRouter()
const match = useMatchStore()
const id = route.params.id as string
const copied = ref(false)

const s = computed(() => match.state)

onMounted(() => match.attach(id))
onBeforeUnmount(() => match.detach())

watch(
  () => [s.value?.status, match.fatal],
  () => {
    if (match.fatal) return void router.replace({ name: 'home' })
    if (s.value?.status === 'in_progress') void router.replace({ name: 'game', params: { id } })
    else if (s.value?.status === 'cancelled' || s.value?.status === 'completed') void router.replace({ name: 'home' })
  },
)

async function copy() {
  if (!s.value) return
  try {
    await navigator.clipboard.writeText(s.value.room_code)
    copied.value = true
    setTimeout(() => (copied.value = false), 1800)
  } catch {
    /* panoya erişilemezse kod zaten ekranda */
  }
}
async function cancel() {
  await match.leave()
  void router.replace({ name: 'home' })
}
</script>

<template>
  <main class="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10 text-center">
    <p class="text-sm font-extrabold uppercase tracking-widest text-ink-soft">Oda kodu</p>
    <button
      class="mx-auto mt-3 rounded-card bg-surface px-8 py-5 text-5xl font-black tracking-[0.25em] shadow-soft transition active:scale-95"
      :aria-label="`Oda kodu ${s?.room_code ?? ''}, kopyalamak için dokun`"
      @click="copy"
    >
      {{ s?.room_code ?? '······' }}
    </button>
    <p class="mt-3 h-5 text-sm font-bold text-ink-soft">{{ copied ? 'Kopyalandı!' : 'Kopyalamak için dokun' }}</p>

    <div class="mt-10 flex items-center justify-center gap-2 font-extrabold" role="status">
      <span class="size-3 animate-pulse rounded-full bg-p1" />
      Rakip bekleniyor…
    </div>
    <p class="mt-2 text-sm font-semibold text-ink-soft">Arkadaşına bu kodu gönder. Katıldığında maç otomatik başlar.</p>

    <PButton class="mt-10" variant="ghost" @click="cancel">Odayı kapat</PButton>
  </main>
</template>
