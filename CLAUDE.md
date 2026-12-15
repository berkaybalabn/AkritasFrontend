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
- `components/map/`: `geoData.ts` (üretilmiş) ilçe yolları + arka plan, `IstanbulMap.vue` tıklanabilir/seçilebilir ilçeler.
- `components/quiz/QuizModal.vue`: 15 sn geri sayım, çoktan seçmeli ve sayısal tahmin.
- `views/GameView.vue`: tüm oyun akışı. Fetihte soru otomatik başlar; meydan okumada ve ilçe seçiminde "haritadan seç → onayla".
- Doğru cevap yalnızca `last_turn.correct_answer` ile tur bittikten sonra gelir.
- **Harita gerçek sınırlardan üretilir:** `src/components/map/geoData.ts` otomatik üretilmiştir (`scripts/build_map.py`, OpenStreetMap verisi, shapely gerekir). Elle düzenleme; betiği yeniden çalıştır. Veri ODbL: haritada "© OpenStreetMap contributors" atfı kalmalı. Bakırköy, Zeytinburnu'yla birleşik çizilir. Betik ayrıca komşu ilçe sınırlarını (`neighbors.json`, aynı Overpass sorgusu) alıp arka planı üretir: komşu ilçe adları, tohumlu rastgele bina/ağaç, tepe, dere, göl. Tepe/dere koordinatları betikteki `HILLS`/`RIVERS`/`LAKE` sabitlerindedir.
- **Piyonlar:** `data/avatars.ts` (anahtarlar backend `AVATARS` ile aynı), `PawnToken.vue` hem HTML'de hem harita SVG'sinde kullanılır; sahip olunan ilçelerde sahibinin piyonu görünür.
- **Fetih animasyonu:** `IstanbulMap.vue` ilçe sahibi değişince eski rengin üstüne yeni rengi merkezden dışa yayar (clipPath, ~1.7 sn), harita sarsılır, şok dalgası ve parçacık çıkar, piyon zıplayarak düşer. `prefers-reduced-motion`'da kapalı. `meId` prop'u kazanç/kayıp tonunu belirler.
- **Ses:** `src/audio/sfx.ts`, harici dosya yok, WebAudio ile sentezlenir. Sessize alma `localStorage` (`akritas.muted`) ve oyun altındaki düğme. Tarayıcı kısıtı yüzünden bağlam ilk dokunuşta açılır (`main.ts`).
- **Soru ekranı:** `QuizModal.vue` tam ekran; tahminde ekran içi tuş takımı (klavye de çalışır). Tur bitince katılımcıya ~3.8 sn aynı ekranda doğru cevap yeşil, yanlış verilenler kırmızı gösterilir (`last_turn`'den). Katılımcı olmayan alttaki sonuç kartını görür.
- **İlçe seçimi tek dokunuş:** `GameView.onPick` onay sormadan meydan okuma/fetih/devri yapar.
- **Logo:** `public/logo.jpg`, `favicon.png`, `icon-192.png` (kaynak: kullanıcının verdiği kule logosu).
- **Renkler karaktere göre:** `data/avatars.ts` `AVATAR_COLORS`; piyon gövdesi, ele geçirilen ilçeler ve skor rozeti bu renkte. `playerColors()` aynı karakter seçildiyse ikinci oyuncuya yedek renk verir. Backend'de renk yok, tamamen frontend.
- **Düello animasyonu:** ilçe bir rakipten alınınca (`IstanbulMap.vue`, `loserId` dolu) galip piyon en yakın kendi ilçesinden koşar, çarpışmada yenilen piyon savrulur, sonra renk yayılır; ses: `playClash` + fetih/kayıp sesi.
- **Maç sonu:** süre dolduğunda başlamış tur/seçim tamamlanır ("Son hamle"); sonuç ekranı son hamleyi göstermek için ~4 sn gecikmeli açılır.
- **Animasyon süreleri** `IstanbulMap.vue` başındaki sabitlerde (koşu 1.1 sn, çarpışma 0.45, yayılma 2.4, oturma 0.4; fetihte yalnızca yayılma). Bot başlama gecikmesi (`bot.py` `think_delay`) animasyon bitsin diye 4–6 sn.
- **v2.0 arayüzü:** haritada yalnızca sunucunun verdiği `attackable` ilçeler seçilebilir; yetenek butonu + `AbilitySheet.vue` (ilçe/kategori seçimi), yetenek kullanımı bildirimi (toast), `GateStrip.vue` (5 sur kapısı), tahkim ve kilit rozetleri haritada. Süre toplamı `active_turn.time_limit_seconds`'tan gelir (Mehter: 9). Kategori gizliyse `category` null gelir.
- **Canlı görünüm:** renkler `style.css` tokenlarında (mor/pembe/turkuaz gradyan zemin), düğmeler `.chunky` (kalın 3D basış), animasyon yardımcıları `.anim-pop/.anim-slide/.anim-shake/.anim-bounce-ok`, kutlama `ui/Confetti.vue` (doğru cevap ve galibiyet). Soru ekranında zorluk 🔥 ile gösterilir, joker butonu `QuizModal` altında (maçta 1 hak, sunucu `state.joker`).

