import { createRouter, createWebHistory } from 'vue-router'
import { usePlayerStore } from '@/stores/playerStore'

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/', name: 'home', component: () => import('@/views/HomeView.vue'), meta: { auth: true } },
    { path: '/login', name: 'login', component: () => import('@/views/LoginView.vue') },
    { path: '/lobby/:id', name: 'lobby', component: () => import('@/views/LobbyView.vue'), meta: { auth: true } },
    { path: '/game/:id', name: 'game', component: () => import('@/views/GameView.vue'), meta: { auth: true } },
    { path: '/result/:id', name: 'result', component: () => import('@/views/ResultView.vue'), meta: { auth: true } },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

router.beforeEach((to) => {
  const player = usePlayerStore()
  if (to.meta.auth && !player.isLoggedIn) return { name: 'login', query: { next: to.fullPath } }
  if (to.name === 'login' && player.isLoggedIn) return { name: 'home' }
})
