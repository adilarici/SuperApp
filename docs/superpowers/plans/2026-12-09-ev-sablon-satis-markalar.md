# EV Modülü — Şablonlar, Satış Dönemi, Yeni Markalar: Uygulama Planı

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adlı kolon şablonları, `salesPeriod` kolonu ve altı markanın güncel modellerinin kataloğa eklenmesi.

**Architecture:** Önceki planın yapısı korunur: `lib.js` saf fonksiyonları, `app.js` DOM işlerini, `data/*.js` veriyi tutar. Üç araştırma oturumu aynı anda çalışacağı için her biri **kendi veri dosyasına** yazar ve id çakışması olmasın diye ayrı id aralıkları kullanır. `lib.js` bu dosyaları tek katalogda birleştirir. Böylece dallar birleşirken çakışma çıkmaz.

**Tech Stack:** HTML, yalın JS, Tailwind CDN, `node --test`, yerel git.

**Spec:** `docs/superpowers/specs/2026-12-09-ev-sablon-satis-markalar-design.md`

## Global Constraints
- Sayfa çift tıkla (`file://`) açılabilmeli. Yalnızca klasik `<script src>` kullanılır.
- Mevcut id'ler (0–101) ve `evdb_platform_*_v5` anahtarları değişmez.
- EV Database sayfaları toplu ve otomatik çekilmez. Araştırma web araması ile, gerekirse tek tek sayfa okunarak yapılır. Kaynak ve kontrol tarihi yazılır, doğrulanamayan alan `est` listesine eklenir.
- Yeni id aralıkları: Audi/BMW/Mercedes/Volvo için 200–299, BYD/MG için 300–399.
- Arayüz metinleri Türkçe kalır.

## Review Focus
- Bozuk veya eski biçimli `evdb_platform_custom_presets_v1` kaydı sayfayı çökertmemeli; boş liste kabul edilmeli (Task 1 testi).
- Şablonda artık olmayan bir kolon anahtarı varsa o anahtar atlanmalı (Task 1 testi).
- `availTo` bugünün ayıyla aynıysa araç hâlâ satışta sayılmalı; yalnızca geçmiş aylar "Satışta değil" olmalı (Task 2 testi).
- Kullanıcı yeni bir varsayılan aracı listesinden çıkardıysa, sonraki açılışta araç geri eklenmemeli (Task 3 testi).
- Ek veri dosyası mevcut bir id'yi taşıyorsa, katalogdaki kaydın yerini almalı ve kopya oluşmamalı (Task 3 testi).

---

### Task 1: Adlı kolon şablonları

**Files:** Modify `modules/ev/lib.js`, `modules/ev/app.js`, `modules/ev/index.html`. Test: `tests/catalog.test.js`

**Interfaces — Produces:**
- `EVLib.upsertPreset(list: {name, cols}[], name: string, cols: string[]) => list`. Ad kırpılır, boş ad hata fırlatır. Aynı ad gelirse kayıt değiştirilir, sıra korunur.
- `EVLib.removePreset(list, name) => list`.
- `EVLib.parsePresets(raw: string|null, validKeys: Set) => list`. Bozuk JSON gelirse `[]` döner, geçersiz kolon anahtarlarını atar.

- [ ] **Step 1: Failing testler**
  - `upsertPreset adds then replaces by name` beklentisi: 2 kayıt, ikinci kayıtla aynı ad gelince uzunluk yine 2, `cols` güncellenmiş.
  - `upsertPreset rejects blank name`.
  - `removePreset drops by name`.
  - `parsePresets tolerates garbage and drops unknown column keys` beklentileri:
    - `parsePresets("{bozuk", keys)` → `[]`
    - `parsePresets('[{"name":"A","cols":["wltp","yok"]}]', new Set(["wltp"]))` → `[{name:"A", cols:["wltp"]}]`
- [ ] **Step 2:** `node --test tests/` → FAIL.
- [ ] **Step 3:** Fonksiyonlar `lib.js` içine yazılır.
- [ ] **Step 4: Arayüz.** Hazır şablonların altına bir satır eklenir: `<input id="presetNameInput" placeholder="Şablon adı">`, "Şablon olarak kaydet" düğmesi (`savePresetBtn`) ve `<div id="customPresets">`. Kayıtlı her şablon bir düğme ve ✕ olarak listelenir. Şablon uygulanırken `fullTitle` ve `variant` başa eklenir. Kayıt `localStorage` içindeki `evdb_platform_custom_presets_v1` anahtarına yazılır.
- [ ] **Step 5:** Testler PASS. Tarayıcıda kontrol: şablon kaydet → yeniden yükle → şablon düğmesi duruyor ve uygulanıyor → ✕ ile siliniyor. Konsolda hata yok.
- [ ] **Step 6:** Commit `feat(ev): named custom column presets`

### Task 2: Satış dönemi kolonu

**Files:** `lib.js`, `app.js`. Test: `tests/catalog.test.js`

**Interfaces — Produces:**
- `RawCar` tipine şu alanlar eklenir: `availFrom?: "YYYY-MM"`, `availTo?: "YYYY-MM" | null`.
- `EVLib.buildCatalog(raw, today = currentYearMonth())` her kayda şunları ekler:
  - `salesPeriod: string`
  - `salesSortKey: string`. `availFrom` değeri ya da `"9999-99"`.
  - `onSale`. `availTo < today` ise `false`. Bunun dışında kayıttaki `onSale` değeri ya da `undefined`.
  - `availFrom` yoksa `est` listesine `salesPeriod` eklenir.
- `EVLib.formatSalesPeriod(availFrom, availTo) => string`. Örnekler:
  - `("2026-03", null)` → `"03/2026'dan beri"`
  - `("2022-02", "2025-02")` → `"02/2022 – 02/2025"`
  - `(undefined)` → `"Bilinmiyor"`

- [ ] **Step 1: Failing testler**
  - `formatSalesPeriod` için yukarıdaki üç örnek.
  - `past availTo derives onSale false`: `today "2026-12"`, `availTo "2025-02"` → `onSale === false`.
  - `availTo equal to current month is still on sale`: `availTo "2026-12"` → `onSale !== false`.
  - `missing availFrom marks salesPeriod estimated`.
- [ ] **Step 2:** FAIL → **Step 3:** uygula → PASS.
- [ ] **Step 4: Arayüz.**
  - `COLUMN_DEFS` listesinde, `deGross` kolonundan önce şu kolon eklenir: `{ key: "salesPeriod", label: "Satış Dönemi (Almanya)", headerHTML: "Satış<br>Dönemi", category: "Fiyat & Vergi", type: "string", align: "center", sortKey: "salesSortKey" }`.
  - `sortCarList`, kolon tanımında `sortKey` varsa o alana göre sıralar.
  - `PRESETS.default` listesine `salesPeriod` eklenir.
  - Kayıtlı bir `evdb_platform_cols_v5` varsa kullanıcının seçimine dokunulmaz.
- [ ] **Step 5:** MG4 (id 0) kaydına `availFrom: "2022-09"`, `availTo: "2026-03"` yazılır. Kaynak ADAC'ın 1. nesil sayfası. Ardından tarayıcıda kontrol edilir.
- [ ] **Step 6:** Commit `feat(ev): sales period column`

### Task 3: Ek veri dosyaları ve yeni varsayılan araçların listeye eklenmesi

**Files:** Create `modules/ev/data/ev-research-premium.js`, `modules/ev/data/ev-research-cn.js`, `modules/ev/data/ev-availability.js`. Modify `lib.js`, `app.js`, `index.html`. Test: `tests/catalog.test.js`

**Interfaces — Produces:**
- Veri dosyası biçimleri:
  - `window.EV_EXTRA = (window.EV_EXTRA || []).concat([ ...RawCar ])`
  - `window.EV_AVAILABILITY = { [id]: { availFrom, availTo, src: [{name, url}] } }`
- `EVLib.mergeCatalog(base, extra, availability) => RawCar[]`. Aynı id gelirse kayıt değiştirilir, yeni id'ler sona eklenir. Bir kayıtta `availFrom` yoksa `availability[id]` uygulanır ve `src` listeleri birleştirilir.
- `EVLib.addNewDefaults(savedIds, catalog, seenMaxId) => { ids, seen }`. `id > seenMaxId` ve `default: true` olan araçlar listenin sonuna eklenir. `seen` katalogdaki en büyük id olur. Bu yüzden kullanıcının çıkardığı araç sonraki açılışta geri gelmez.
- `index.html` dosyasındaki script sırası: `ev-catalog.js`, `ev-research-premium.js`, `ev-research-cn.js`, `ev-availability.js`, `lib.js`, `app.js`.

- [ ] **Step 1: Failing testler**
  - `mergeCatalog replaces same id and appends new`.
  - `mergeCatalog applies availability only when record lacks availFrom`.
  - `addNewDefaults appends unseen defaults once`: ilk çağrıda eklenir. Kullanıcı aracı çıkarıp `seen` değeriyle tekrar çağırınca araç geri eklenmez.
  - `extra ids stay within their ranges`: premium 200–299, cn 300–399, çakışma yok. Bu test henüz boş dosyalarla geçer, araştırma oturumlarını korumak için şimdiden yazılır.
- [ ] **Step 2:** FAIL → **Step 3:** uygula. Üç veri dosyası boş stub olarak oluşturulur, `app.js` birleştirilmiş kataloğu ve `evdb_platform_catalog_seen_v1` anahtarını kullanır → PASS.
- [ ] **Step 4:** Tarayıcıda kontrol: davranış aynı kalmalı, konsolda hata olmamalı.
- [ ] **Step 5:** Commit `feat(ev): research data overlay files and auto-adding new default cars`

### Task 4a / 4b / 4c: Araştırma (ayrı oturumlar)

Task 3 commit edildikten sonra paralel oturumlar olarak başlatılır. Her oturum yalnızca kendi dosyasına yazar.

- **4a.** Audi, BMW, Mercedes ve Volvo. Dosya: `ev-research-premium.js`, id'ler 200–299. Katalogdaki mevcut araçlar (ilgili id'ler, 0–101 aralığında) güncellenmiş tam kayıt olarak aynı id ile bu dosyaya yazılır.
- **4b.** BYD ve MG. Dosya: `ev-research-cn.js`, id'ler 300–399. MG4 Luxury (id 0) dokunulmadan kalır.
- **4c.** Geri kalan bütün araçların (Tesla, Hyundai, Kia, Renault, VW, Skoda vb.) satış dönemi. Dosya: `ev-availability.js`.

Her oturum için ortak kurallar:
- Satışta olan yeni varyantlar `default: true` işaretlenir.
- Her kayıtta `src`, `checked`, `availFrom` ve `availTo` bulunur.
- Kayıt tablonun beklediği bütün alanları taşır; doğrulanamayan alan yakın varyanttan alınır ve `est` listesine eklenir.
- `node --test tests/` geçmeli ve tarayıcıda konsol hatası olmamalı.
