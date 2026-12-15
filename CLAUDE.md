# CLAUDE.md — Akritas Frontend

Spesifikasyon: backend reposundaki `docs/akritas-proje-dokumani.md`. Backend: `/Users/berkaybalaban/PycharmProjects/AkritasBackend` (kurallar ve API orada; frontend yalnızca tüketir).

## Çalıştırma
- `npm install`, `npm run dev` (5173). Backend `localhost:8000` açık olmalı (`python manage.py runserver`).
- `.env.local`: `VITE_API_BASE_URL` (bkz. `.env.example`). Derleme: `npm run build` (vue-tsc + vite).

## Yığın
Vue 3 (`<script setup>`, TypeScript), Vite, Pinia, Vue Router, Tailwind v4 (`src/style.css` içindeki `@theme` = pastel token'lar), fetch tabanlı istemci (`src/api/client.ts`).

## Mimari
- `stores/matchStore.ts`: durum + polling (1 sn, `?since=<version>`), sunucu saat farkı (`serverNow`), eylemler. Geri sayımlar sunucu deadline'larından hesaplanır, yerel saate güvenilmez.
- `stores/playerStore.ts`: misafir oturumu, `localStorage['akritas.session']`. 401 gelirse otomatik girişe döner.
- `components/map/`: `geometry.ts` ilçe çokgenleri (köşeleri yuvarlatılır), `IstanbulMap.vue` tıklanabilir/seçilebilir ilçeler.
- `components/quiz/QuizModal.vue`: 15 sn geri sayım, çoktan seçmeli ve sayısal tahmin.
- `views/GameView.vue`: tüm oyun akışı. Fetihte soru otomatik başlar; meydan okumada ve ilçe seçiminde "haritadan seç → onayla".
- Doğru cevap yalnızca `last_turn.correct_answer` ile tur bittikten sonra gelir.
- **Harita gerçek sınırlardan üretilir:** `src/components/map/geoData.ts` otomatik üretilmiştir (`scripts/build_map.py`, OpenStreetMap verisi, shapely gerekir). Elle düzenleme; betiği yeniden çalıştır. Veri ODbL: haritada "© OpenStreetMap contributors" atfı kalmalı. Bakırköy, Zeytinburnu'yla birleşik çizilir.
- **Piyonlar:** `data/avatars.ts` (anahtarlar backend `AVATARS` ile aynı), `PawnToken.vue` hem HTML'de hem harita SVG'sinde kullanılır; sahip olunan ilçelerde sahibinin piyonu görünür.
