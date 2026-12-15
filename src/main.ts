import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { setUnauthorizedHandler } from './api/client'
import { usePlayerStore } from './stores/playerStore'
import './style.css'

const app = createApp(App)
app.use(createPinia())

// Oturum anahtarı geçersizse (ör. veritabanı sıfırlandı) girişe dön.
setUnauthorizedHandler(() => {
  usePlayerStore().logout()
  void router.replace({ name: 'login' })
})

app.use(router)
app.mount('#app')
