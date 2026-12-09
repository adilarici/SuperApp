# EV Modülü — Onarım ve Veri Araştırması Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gemini'den gelen EV karşılaştırma sayfasını çalışır hale getirmek, veriyi koddan ayırmak ve değerleri web araştırmasıyla kaynaklı hale getirmek.

**Architecture:** Derleme adımı olmayan statik sayfa. `index.html` sayfanın iskeletini, `lib.js` saf hesap fonksiyonlarını, `app.js` DOM ve durum yönetimini taşır. `data/ev-catalog.js` ise `window.EV_CATALOG` üzerinden katalog verisini sağlar. `lib.js` dosyası hem tarayıcıda (`window.EVLib`) hem Node'da (`module.exports`) çalışır, böylece Node'un kendi test aracıyla test edilebilir.

**Tech Stack:** HTML, yalın JS, Tailwind CDN, Node 26 (`node --test`), git (yalnızca yerel depo).

**Spec:** `docs/superpowers/specs/2026-12-09-ev-veri-arastirma-design.md`

## Global Constraints
- Sayfa `modules/ev/index.html` dosyasına çift tıklanarak (`file://`) açılabilmeli. `fetch` ve ES modülleri kullanılmaz, yalnızca klasik `<script src>` etiketleri kullanılır.
- Araç `id` değerleri (0–101) değişmez. `localStorage` anahtarları (`evdb_platform_*_v5`) değişmez.
- EV Database sayfaları toplu ve otomatik çekilmez. Araştırma web araması ve tek tek sayfa okuma ile yapılır.
- Kaynağı olmayan ya da formülle türetilen değer `≈` işaretiyle ve "tahmini" notuyla gösterilir.
- Arayüz metinleri Türkçe kalır.
- Gemini'nin orijinal dosyası (`gemini-orijinal/`) değiştirilmez.

## Review Focus
- Eski bir `localStorage` kaydında (favoriler veya seçili araçlar) artık katalogda olmayan bir id bulunabilir. Sayfa çökmemeli, o id sessizce atlanmalı (Task 1 smoke testi).
- Bir kayıtta hava kırılımı alanı eksik olabilir. O alan türetilmeli ve `est` listesine girmeli (Task 3 testi).
- Kolon sıralaması `≈` işaretli hücrelerde de sayısal değere göre yapılmalı. İşaret yalnızca görüntüde olmalı (Task 3).
- `onSale: false` olan araç tabloda görünmeli ve rozetle işaretlenmeli, filtrelenip gizlenmemeli (Task 4).
- CSV dışa aktarımında tahmini değerler sayı olarak yazılmalı. Biçimlendirilmiş metin (`≈ 360 km`) CSV'ye girmemeli (Task 3 testi).

---

### Task 1: Proje iskeleti ve dosyayı bölme (davranış aynı, yalnızca söz dizimi hatası düzeltilir)

**Files:**
- Create: `.gitignore`, `modules/ev/index.html`, `modules/ev/app.js`, `modules/ev/lib.js`, `modules/ev/data/ev-catalog.js`, `tests/catalog.test.js`
- Kaynak: `gemini-orijinal/elektrikli_arac_karsilastirma.html` (yalnızca okunur)

**Interfaces:**
- Produces: `window.EV_CATALOG: RawCar[]` (RAW_CATALOG'un birebir kopyası). `EVLib.buildCatalog(raw: RawCar[]) => Car[]` (şimdilik eski FULL_CATALOG türetimi). `EVLib.enrichCarFinancials(car, {eurRate, otvRate, kdvRate}) => Car` (state parametre olarak alınır).

- [ ] **Step 1:** `git init`. `.gitignore` dosyasına `node_modules/` ve `.DS_Store` yaz. İlk commit orijinal dosyayla birlikte yapılır.
- [ ] **Step 2: Failing test** — `tests/catalog.test.js`. `vm` ile `ev-catalog.js` dosyasını sahte bir `window` içinde çalıştırır ve `lib.js` dosyasını `require` ile yükler. Testler:
  - `catalog has 102 cars with unique ids 0..101`
  - `buildCatalog derives fullTitle = brand + " " + model`
  - `enrichCarFinancials` için MG4 (id 0), kur 55,51, ÖTV 25, KDV 20 değerleriyle beklenenler: `deNetEur === 33605`, `finalTry === 2798124`. Bu değerler Gemini sohbetindeki tabloyla aynıdır.
- [ ] **Step 3:** `node --test tests/` → FAIL (dosyalar yok).
- [ ] **Step 4:** Orijinal dosyayı böl. CSS ve HTML `index.html` dosyasına gider. Script sırası: `data/ev-catalog.js`, `lib.js`, `app.js`. `getBrandBadgeClass` haritasını kapat ve kalan markalar için renk ekle; tanımsız markada slate renk kullanılır.
- [ ] **Step 5:** `node --test tests/` → PASS.
- [ ] **Step 6: Tarayıcı smoke testi.** `index.html` uygulama içi tarayıcıda açılır. Beklenen: 29 satır, konsolda hata yok. Ardından `localStorage.evdb_platform_favs_v5 = "[0, 999]"` ile sayfa yeniden yüklenir. Beklenen: favorilerde yalnızca MG4 var, hata yok.
- [ ] **Step 7:** Commit `refactor(ev): split Gemini page into data/lib/app, fix syntax error`

### Task 2: Kayıp katalog arama alanı ve düğmeler; ölü kodun temizliği

**Files:** Modify `modules/ev/index.html`, `modules/ev/app.js`

**Interfaces:**
- Consumes: Task 1'deki `app.js` dosyası. Burada zaten çağrılan id'lerin HTML karşılıkları eklenir: `catalogSearchWrapper`, `catalogSearchInput`, `browseCatalogBtn`, `catalogDropdown`, `totalCatalogCount`, `loadAllCatalogBtn`, `resetDefaultCarsBtn`, `exportCsvBtn`.

- [ ] **Step 1:** Header'daki filtre satırının üstüne bir arama alanı eklenir. Alanın placeholder'ı "Katalogda ara ve tabloya ekle (Taycan, ID.7, EX30…)" olur. Yanında "Kataloğa Göz At", "Tümünü Yükle (<span id=totalCatalogCount>)", "Varsayılan Listeye Dön (29)" ve "CSV İndir" düğmeleri bulunur. Açılır liste `absolute`, `max-h-96` ve kaydırılabilir olur.
- [ ] **Step 2:** `getFilteredAndSortedCars` fonksiyonunun ilk (ölü) kopyası ile `renderTable()` silinir. Kalan kopya `sortCarList` fonksiyonunu kullanacak şekilde sadeleştirilir.
- [ ] **Step 3: Tarayıcıda doğrulama.** "taycan" aranınca 2 sonuç çıkmalı. "+ Tabloya Ekle" ile satır sayısı 30 olmalı. "Tümünü Yükle" ile 102 satır görünmeli. "Varsayılan Listeye Dön" ile 29 satıra dönülmeli. "CSV İndir" ile dosya indirilmeli. Konsolda hata olmamalı.
- [ ] **Step 4:** Commit `fix(ev): restore catalog search and action buttons lost in Gemini output`

### Task 3: Tahmini değerlerin işaretlenmesi

**Files:** Modify `modules/ev/lib.js`, `modules/ev/app.js`. Test: `tests/catalog.test.js`

**Interfaces:**
- Produces: `Car.est: string[]`. Bu liste, kayıtta bulunmayıp formülle türetilen ya da ham kayıtta `est` listesinde geçen alanların anahtarlarını tutar. `RawCar` tipine şu isteğe bağlı alanlar eklenir: `coldCity, coldHighway, coldCombined, mildCity, mildHighway, mildCombined, est: string[], src: {name: string, url: string}[], checked: "YYYY-MM-DD", onSale: boolean`.
- Ayrıca `EVLib.isEstimated(car, key) => boolean` sağlanır.

- [ ] **Step 1: Failing testler**
  - `derived weather fields are marked estimated when absent`: `buildCatalog([{...mg4, coldCity: undefined}])[0].est` içinde `coldCity` bulunmalı.
  - `provided weather fields are used as-is and not estimated`: `coldCity: 300` verildiğinde sonuç 300 olmalı ve `est` içinde `coldCity` bulunmamalı.
  - `raw est list is preserved`: `est: ["charge15Min"]` → `isEstimated(car, "charge15Min") === true`.
  - `cold/mild consumption follow their range field`: `coldCombined` türetildiyse `coldCons` da `est` listesinde olmalı. `consumption` ise yalnızca `evdbRange` veya `batNet` `est` listesindeyse tahmini sayılır.
- [ ] **Step 2:** `node --test` → FAIL.
- [ ] **Step 3:** `buildCatalog` fonksiyonunda `car.X ?? Math.round(...)` kullanılır, türetilen alan `est` listesine eklenir. Mevcut çarpanlar yedek olarak korunur.
- [ ] **Step 4:** `renderCell` içinde `isEstimated` doğruysa hücre `opacity-60` ile gösterilir, değerin başına `≈` eklenir ve `title="Tahmini değer — kaynakta bulunamadı"` atanır. Sıralama ve CSV ham sayıyı kullanır. CSV için test: `exportRows(cars, defs)` saf fonksiyonu `lib.js` dosyasına taşınır, `≈` içermediği doğrulanır.
- [ ] **Step 5:** `node --test` → PASS. Tarayıcıda hava kolonları `≈` ile, WLTP kolonu işaretsiz görünmeli.
- [ ] **Step 6:** Footer'daki "EVDB standartlarına göre hesaplanmıştır" ifadesi doğru bilgiyle değiştirilir: "≈ işaretli değerler tahminidir". Ardından commit.

### Task 4: Araştırma — 1. aşama (id 0–28)

**Files:** Modify `modules/ev/data/ev-catalog.js`, `modules/ev/app.js` (yalnızca rozetler için). Test: `tests/catalog.test.js`

- [ ] **Step 1: Failing test** — `phase-1 cars (id 0..28) have src[] non-empty and checked date`.
- [ ] **Step 2: Araştırma.** Her model ailesi için (MG4, Model Y, Model 3, Ioniq 5, EV6, Scenic, EV4, EV3) web araması yapılır ve gerekirse tek sayfa okunur. Kaynak sırası: üreticinin Almanya fiyat listesi veya konfigüratörü → ADAC Autokatalog / Autobild → arama sonuçlarındaki EVDB özetleri. Her alan doğrulanır ya da `est` listesine eklenir. Ayrıca `src` ve `checked: "2026-12-09"` (araştırma günü) yazılır. Aralık 2026'da Almanya'da satılmayan varyant `onSale: false` yapılır.
- [ ] **Step 3:** `onSale === false` olan araçların varyant hücresine "Satışta değil" rozeti eklenir. Marka ve model hücresinin `title` niteliğine kaynak adları yazılır.
- [ ] **Step 4:** `node --test` → PASS. Tarayıcıda kontrol edilir. Değişen değerlerin listesi kullanıcıya özet tablo olarak sunulur (araç, alan, eski değer → yeni değer, kaynak).
- [ ] **Step 5:** Commit `data(ev): research and source phase-1 cars (0-28)`

### Task 5: Araştırma — 2. aşama (id 29–101)

Ayrı bir oturumda yapılır. Task 4'ün 2–5. adımları uygulanır, test aralığı 29..101 olarak genişletilir. Kullanıcı 1. aşamanın sonucunu gördükten sonra başlanır.
