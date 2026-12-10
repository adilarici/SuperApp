// Katalog: ham veri data/ev-catalog.js, türetim lib.js
// Ana katalog + araştırma ek dosyaları (data/ev-research-*.js, data/ev-availability.js)
const FULL_CATALOG = EVLib.buildCatalog(
  EVLib.mergeCatalog(window.EV_CATALOG, window.EV_EXTRA || [], window.EV_AVAILABILITY || {})
);
const DEFAULT_CAR_COUNT = FULL_CATALOG.filter((c) => c.default).length;

// =========================================================================
// 2. 56 KOLONLUK EV-DATABASE ÖZELLİK TANIMLARI
// =========================================================================
const COLUMN_DEFS = [
  // Sabit Kimlik Kolonları
  { key: "fullTitle", label: "Marka & Model", headerHTML: "Marka & Model", category: "Sabit", type: "string", align: "left", locked: true },
  { key: "variant", label: "Varyant / Donanım", headerHTML: "Varyant / Donanım", category: "Sabit", type: "string", align: "left", locked: true },

  // 1. Fiyat & Vergi (8 Kolon)
  { key: "salesPeriod", label: "Satış Dönemi (Almanya)", headerHTML: "Satış<br>Dönemi", category: "Fiyat & Vergi", type: "string", align: "center", sortKey: "salesSortKey" },
  { key: "deGross", label: "Almanya Brüt (€)", headerHTML: "Almanya Brüt<br><span class='text-[10px] font-normal text-slate-500'>(%19 MwSt)</span>", category: "Fiyat & Vergi", type: "number", align: "right" },
  { key: "deNetEur", label: "Almanya Vergisiz (€)", headerHTML: "Almanya<br>Vergisiz (€)", category: "Fiyat & Vergi", type: "number", align: "right" },
  { key: "deNetTry", label: "Almanya Vergisiz (TL)", headerHTML: "Almanya<br>Vergisiz (TL)", category: "Fiyat & Vergi", type: "number", align: "right" },
  { key: "withOtvTry", label: "ÖTV Dahil Tutar (TL)", headerHTML: "ÖTV Dahil<br>Tutar (TL)", category: "Fiyat & Vergi", type: "number", align: "right" },
  { key: "finalTry", label: "Nihai Vergili Fiyat (TL)", headerHTML: "KDV Dahil<br>Nihai Fiyat (TL)", category: "Fiyat & Vergi", type: "number", align: "right", thBg: "bg-indigo-50/70 text-indigo-950" },
  { key: "deEurPerKm", label: "Almanya Fiyat/Menzil (€/km)", headerHTML: "Almanya<br>€/km (EVDB)", category: "Fiyat & Vergi", type: "number", align: "right" },
  { key: "pricePerKm", label: "TR 1 km WLTP Fiyatı (TL)", headerHTML: "1 km WLTP<br>Fiyatı (TL)", category: "Fiyat & Vergi", type: "number", align: "right", thBg: "bg-emerald-50/70 text-emerald-950" },
  { key: "pricePerEvdbKm", label: "TR 1 km EVDB Fiyatı (TL)", headerHTML: "1 km EVDB<br>Fiyatı (TL)", category: "Fiyat & Vergi", type: "number", align: "right" },

  // 2. Gerçek Dünya Menzili - EVDB Real Range (8 Kolon)
  { key: "evdbRange", label: "EVDB Karma Menzil (km)", headerHTML: "EVDB Gerçek<br>Menzil (km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right", thBg: "bg-sky-50/70 text-sky-950" },
  { key: "wltp", label: "WLTP Karma Menzil (km)", headerHTML: "WLTP Karma<br>Menzil (km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },
  { key: "coldCity", label: "Şehir İçi - Soğuk -10°C (km)", headerHTML: "Şehir -10°C<br>(km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },
  { key: "coldHighway", label: "Otoyol - Soğuk -10°C (km)", headerHTML: "Otoyol -10°C<br>(km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },
  { key: "coldCombined", label: "Karma - Soğuk -10°C (km)", headerHTML: "Karma -10°C<br>(km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },
  { key: "mildCity", label: "Şehir İçi - Ilıman 23°C (km)", headerHTML: "Şehir 23°C<br>(km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },
  { key: "mildHighway", label: "Otoyol - Ilıman 23°C (km)", headerHTML: "Otoyol 23°C<br>(km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },
  { key: "mildCombined", label: "Karma - Ilıman 23°C (km)", headerHTML: "Karma 23°C<br>(km)", category: "Gerçek Menzil (EVDB)", type: "number", align: "right" },

  // 3. Batarya & Mimari (7 Kolon)
  { key: "batNet", label: "Batarya Net Kapasite (kWh)", headerHTML: "Batarya Net<br>(kWh)", category: "Batarya & Mimari", type: "number", align: "right" },
  { key: "batGross", label: "Batarya Nominal/Brüt (kWh)", headerHTML: "Batarya Brüt<br>(kWh)", category: "Batarya & Mimari", type: "number", align: "right" },
  { key: "arch", label: "Elektrik Mimarisi (400V/800V)", headerHTML: "Mimari<br>(Volt)", category: "Batarya & Mimari", type: "string", align: "center" },
  { key: "chem", label: "Batarya Kimyası (NMC/LFP)", headerHTML: "Batarya<br>Kimyası", category: "Batarya & Mimari", type: "string", align: "center" },
  { key: "precond", label: "Batarya Ön Isıtma", headerHTML: "Batarya<br>Ön Isıtma", category: "Batarya & Mimari", type: "boolean", align: "center" },
  { key: "navPrecond", label: "Navigasyonla Oto. Ön Isıtma", headerHTML: "Nav. Oto.<br>Ön Isıtma", category: "Batarya & Mimari", type: "boolean", align: "center" },
  { key: "warranty", label: "Batarya Garantisi", headerHTML: "Batarya<br>Garantisi", category: "Batarya & Mimari", type: "string", align: "center" },

  // 4. Hızlı Şarj (DC) & Uzun Yol (10 Kolon)
  { key: "dcMax", label: "Maks. DC Şarj Gücü (kW)", headerHTML: "Max DC<br>Güç (kW)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right" },
  { key: "dcAvg", label: "Ort. DC Gücü %10-80 (kW)", headerHTML: "Ort. DC Güç<br>%10-80 (kW)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right" },
  { key: "dc10to80", label: "%10-80 DC Şarj Süresi (dk)", headerHTML: "%10-80 DC<br>Süre (dk)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right" },
  { key: "evdbKmPerMin", label: "1 dakikada Kazanılan Menzil (EVDB)", headerHTML: "1 dakikada Kazanılan<br>Menzil (EVDB)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right" },
  { key: "wltpKmPerMin", label: "1 dakikada Kazanılan Menzil (WLTP)", headerHTML: "1 dakikada Kazanılan<br>Menzil (WLTP)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right" },
  { key: "dcSpeedKmH", label: "DC Şarj Hızı (km/sa)", headerHTML: "DC Şarj<br>Hızı (km/sa)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right" },
  { key: "charge15Min", label: "15 Dk Şarj Menzili (km)", headerHTML: "15 Dk Şarj<br>Menzili (km)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right", thBg: "bg-cyan-50/70 text-cyan-950" },
  { key: "charge15KmPerMin", label: "1 Dakikada Kazanılan Menzil (15 Dk Şarj)", headerHTML: "1 Dakikada Kazanılan<br>Menzil (15 Dk Şarj)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right", thBg: "bg-cyan-50/70 text-cyan-950" },
  { key: "oneStopRange", label: "1-Stop Menzil (km)", headerHTML: "1-Stop<br>Menzil (km)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "right", thBg: "bg-teal-50/70 text-teal-950" },
  { key: "roadtripScore", label: "Uzun Yol Uygunluk Puanı (/5)", headerHTML: "Uzun Yol<br>Puanı (/5)", category: "Hızlı Şarj & Uzun Yol", type: "number", align: "center" },
  { key: "autocharge", label: "Autocharge Desteği", headerHTML: "Autocharge", category: "Hızlı Şarj & Uzun Yol", type: "boolean", align: "center" },
  { key: "plugCharge", label: "Plug & Charge (ISO 15118)", headerHTML: "Plug &<br>Charge", category: "Hızlı Şarj & Uzun Yol", type: "boolean", align: "center" },
  { key: "portLoc", label: "Şarj Portu Yeri", headerHTML: "Şarj Portu<br>Konumu", category: "Hızlı Şarj & Uzun Yol", type: "string", align: "center" },

  // 5. Ev / AC Şarj & V2X (7 Kolon)
  { key: "acMax", label: "Maks. AC Şarj Gücü (kW)", headerHTML: "Max AC<br>Güç (kW)", category: "AC Şarj & V2X", type: "number", align: "right" },
  { key: "acPhase", label: "AC Faz Sayısı", headerHTML: "AC Faz", category: "AC Şarj & V2X", type: "string", align: "center" },
  { key: "acTime", label: "AC %0-100 Şarj Süresi", headerHTML: "AC %0-100<br>Süre", category: "AC Şarj & V2X", type: "string", align: "right" },
  { key: "acSpeedKmH", label: "AC Şarj Hızı (km/sa)", headerHTML: "AC Şarj<br>Hızı (km/sa)", category: "AC Şarj & V2X", type: "number", align: "right" },
  { key: "v2l", label: "V2L Desteği & Gücü", headerHTML: "V2L<br>Desteği", category: "AC Şarj & V2X", type: "string", align: "center" },
  { key: "v2h", label: "V2H / V2G Desteği", headerHTML: "V2H / V2G", category: "AC Şarj & V2X", type: "boolean", align: "center" },
  { key: "heatPump", label: "Isı Pompası (Heat Pump)", headerHTML: "Isı<br>Pompası", category: "AC Şarj & V2X", type: "boolean", align: "center" },

  // 6. Enerji Tüketimi (5 Kolon)
  { key: "consumption", label: "EVDB Karma Tüketim (Wh/km)", headerHTML: "EVDB Tüketim<br>(Wh/km)", category: "Enerji Tüketimi", type: "number", align: "right" },
  { key: "wltpCons", label: "WLTP Nominal Tüketim (Wh/km)", headerHTML: "WLTP Tüketim<br>(Wh/km)", category: "Enerji Tüketimi", type: "number", align: "right" },
  { key: "coldCons", label: "Soğuk Hava Tüketimi -10°C", headerHTML: "Soğuk Tüketim<br>(Wh/km)", category: "Enerji Tüketimi", type: "number", align: "right" },
  { key: "mildCons", label: "Ilıman Hava Tüketimi 23°C", headerHTML: "Ilıman Tüketim<br>(Wh/km)", category: "Enerji Tüketimi", type: "number", align: "right" },
  { key: "co2", label: "CO2 Emisyonu (g/km)", headerHTML: "CO2<br>(g/km)", category: "Enerji Tüketimi", type: "number", align: "right" },

  // 7. Performans & Aktarma (6 Kolon)
  { key: "drive", label: "Çekiş Tipi (RWD/AWD/FWD)", headerHTML: "Çekiş", category: "Performans & Aktarma", type: "string", align: "center" },
  { key: "powerHp", label: "Toplam Güç (hp)", headerHTML: "Güç<br>(hp)", category: "Performans & Aktarma", type: "number", align: "right" },
  { key: "powerKw", label: "Toplam Güç (kW)", headerHTML: "Güç<br>(kW)", category: "Performans & Aktarma", type: "number", align: "right" },
  { key: "torque", label: "Toplam Tork (Nm)", headerHTML: "Tork<br>(Nm)", category: "Performans & Aktarma", type: "number", align: "right" },
  { key: "accel", label: "0-100 km/s Hızlanma (sn)", headerHTML: "0-100 km/s<br>(sn)", category: "Performans & Aktarma", type: "number", align: "right" },
  { key: "topSpeed", label: "Maksimum Hız (km/s)", headerHTML: "Max Hız<br>(km/s)", category: "Performans & Aktarma", type: "number", align: "right" },

  // 8. Boyutlar, Bagaj & Çeki (13 Kolon)
  { key: "body", label: "Gövde Tipi", headerHTML: "Gövde<br>Tipi", category: "Boyut, Bagaj & Çeki", type: "string", align: "center" },
  { key: "seg", label: "Segment", headerHTML: "Segment", category: "Boyut, Bagaj & Çeki", type: "string", align: "center" },
  { key: "seats", label: "Koltuk Sayısı", headerHTML: "Koltuk", category: "Boyut, Bagaj & Çeki", type: "number", align: "center" },
  { key: "dims", label: "Uzunluk × Genişlik × Yükseklik", headerHTML: "U × G × Y<br>(mm)", category: "Boyut, Bagaj & Çeki", type: "string", align: "center" },
  { key: "wheelbase", label: "Aks Mesafesi (mm)", headerHTML: "Aks Mesafesi<br>(mm)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "trunk", label: "Arka Bagaj - Trunk (L)", headerHTML: "Trunk<br>(Arka L)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right", thBg: "bg-amber-50/70 text-amber-950" },
  { key: "frunk", label: "Ön Bagaj - Frunk (L)", headerHTML: "Frunk<br>(Ön L)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right", thBg: "bg-amber-50/70 text-amber-950" },
  { key: "trunkFold", label: "Koltuklar Yatık Bagaj (L)", headerHTML: "Yatık Bagaj<br>(L)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "weight", label: "Boş Ağırlık (kg)", headerHTML: "Boş Ağırlık<br>(kg)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "maxWeight", label: "Azami Yüklü Ağırlık (kg)", headerHTML: "Azami Yüklü<br>(kg)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "towBraked", label: "Frenli Çeki Kapasitesi (kg)", headerHTML: "Frenli Çeki<br>(kg)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "towUnbraked", label: "Frensiz Çeki Kapasitesi (kg)", headerHTML: "Frensiz Çeki<br>(kg)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "roofLoad", label: "Tavan Yükü (kg)", headerHTML: "Tavan Yükü<br>(kg)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" },
  { key: "turnCircle", label: "Dönüş Çapı (m)", headerHTML: "Dönüş Çapı<br>(m)", category: "Boyut, Bagaj & Çeki", type: "number", align: "right" }
];

// Hazır Şablonlar (Presets)
const PRESETS = {
  default: ["fullTitle", "variant", "salesPeriod", "deGross", "deNetEur", "deNetTry", "withOtvTry", "finalTry", "wltp", "pricePerKm", "charge15Min", "charge15KmPerMin", "evdbKmPerMin", "wltpKmPerMin", "oneStopRange", "trunk", "frunk"],
  roadtrip: ["fullTitle", "variant", "finalTry", "evdbRange", "coldHighway", "mildHighway", "batNet", "arch", "dcMax", "dcAvg", "dc10to80", "evdbKmPerMin", "wltpKmPerMin", "charge15Min", "charge15KmPerMin", "oneStopRange", "roadtripScore", "precond"],
  battery: ["fullTitle", "variant", "finalTry", "batNet", "batGross", "chem", "arch", "consumption", "coldCons", "mildCons", "acMax", "v2l", "v2h", "heatPump"],
  family: ["fullTitle", "variant", "finalTry", "body", "seg", "seats", "dims", "wheelbase", "trunk", "frunk", "trunkFold", "weight", "towBraked", "roofLoad"],
  evdbFull: ["fullTitle", "variant", "finalTry", "evdbRange", "coldCombined", "mildCombined", "batNet", "chem", "arch", "consumption", "dcMax", "dcAvg", "dc10to80", "evdbKmPerMin", "wltpKmPerMin", "charge15Min", "charge15KmPerMin", "oneStopRange", "roadtripScore", "acMax", "v2l", "heatPump", "drive", "powerHp", "torque", "accel", "trunk", "frunk", "towBraked"],
  all: COLUMN_DEFS.map((c) => c.key)
};

// Daha önce kullanıcıya sunulmuş varsayılan araç id'leri (JSON dizi).
const OFFERED_LS_KEY = "evdb_platform_defaults_offered_v2";

// Kolon genişlikleri (iki tabloda ortak). loadSavedState bunu erken okuduğu için burada tanımlı.
const COLWIDTH_LS_KEY = "evdb_platform_colwidths_v1";

const LS_KEYS = {
  cols: "evdb_platform_cols_v5",
  cars: "evdb_platform_cars_v5",
  favs: "evdb_platform_favs_v5",
  rates: "evdb_platform_rates_v5"
};
// Ana tabloda gösterilecek markalar (kalıcı). Seçim yoksa tablo boş kalır.
const BRANDS_LS_KEY = "evdb_platform_brands_v1";
function loadBrandFilters() {
  try {
    const v = JSON.parse(localStorage.getItem(BRANDS_LS_KEY) || "[]");
    return Array.isArray(v) ? v.filter((b) => typeof b === "string") : [];
  } catch (e) {
    return [];
  }
}
function setBrandFilters(list) {
  state.brandFilters = list;
  try {
    localStorage.setItem(BRANDS_LS_KEY, JSON.stringify(list));
  } catch (e) {}
}

// Sonradan eklenen kolonlar, kayıtlı kolon listesine birer kez eklenir (kullanıcı sonra kaldırabilir).
const NEW_COLUMN_ADDS = [
  { flag: "evdb_platform_kmpermin_cols_added_v1", keys: ["evdbKmPerMin", "wltpKmPerMin"], after: ["dc10to80", "charge15Min"] },
  { flag: "evdb_platform_charge15_permin_added_v1", keys: ["charge15KmPerMin"], after: ["charge15Min"] }
];

const CURRENT_CAR_ID = 0; // MG4 Luxury (64 kWh RWD)

// Mevcut aracın varsayılan olarak en üstte durmasını sağlayan yardımcı fonksiyon
function ensureCurrentCarTop(idList) {
  const idx = idList.indexOf(CURRENT_CAR_ID);
  if (idx > 0) {
    const copy = [...idList];
    copy.splice(idx, 1);
    copy.unshift(CURRENT_CAR_ID);
    return copy;
  }
  return idList;
}

// =========================================================================
// 3. UYGULAMA DURUMU (STATE) & KALICI DEPOLAMA
// =========================================================================
function loadSavedState() {
  let savedCols = [...PRESETS.default];
  let savedCarIds = ensureCurrentCarTop(FULL_CATALOG.filter((c) => c.default).map((c) => c.id));
  let savedFavIds = [];
  let savedRates = { eurRate: 55.51, otvRate: 25, kdvRate: 20 };

  try {
    const rawCols = localStorage.getItem(LS_KEYS.cols);
    if (rawCols) {
      const parsed = JSON.parse(rawCols);
      const valid = new Set(COLUMN_DEFS.map((c) => c.key));
      const filtered = parsed.filter((k) => valid.has(k));
      if (filtered.length >= 2) savedCols = filtered;
    }
    // Dakikada kazanılan menzil kolonları bir kez, kayıtlı kolon listesine de eklenir.
    for (const { flag, keys, after } of NEW_COLUMN_ADDS) {
      if (localStorage.getItem(flag) !== null) continue;
      const add = keys.filter((k) => !savedCols.includes(k));
      if (add.length) {
        const anchor = after.find((k) => savedCols.includes(k));
        const at = anchor ? savedCols.indexOf(anchor) : -1;
        savedCols = at >= 0 ? [...savedCols.slice(0, at + 1), ...add, ...savedCols.slice(at + 1)] : [...savedCols, ...add];
        localStorage.setItem(LS_KEYS.cols, JSON.stringify(savedCols));
      }
      localStorage.setItem(flag, "1");
    }
    const rawCars = localStorage.getItem(LS_KEYS.cars);
    if (rawCars) {
      const parsedCars = JSON.parse(rawCars);
      if (Array.isArray(parsedCars) && parsedCars.length > 0) savedCarIds = parsedCars;
    }
    const rawFavs = localStorage.getItem(LS_KEYS.favs);
    if (rawFavs) {
      const parsedFavs = JSON.parse(rawFavs);
      if (Array.isArray(parsedFavs)) savedFavIds = parsedFavs;
    }
    const rawRates = localStorage.getItem(LS_KEYS.rates);
    if (rawRates) {
      const parsedRates = JSON.parse(rawRates);
      if (parsedRates.eurRate) savedRates = parsedRates;
    }
  } catch (e) {}

  // Yeni varsayılan araçları kayıtlı listeye bir kez ekle; kullanıcının çıkardıkları geri gelmez.
  // İlk kayıt yoksa: listesi kayıtlı kullanıcıya ana kataloğun eski varsayılanları sunulmuş sayılır.
  try {
    let offered;
    const rawOffered = localStorage.getItem(OFFERED_LS_KEY);
    if (rawOffered) offered = JSON.parse(rawOffered);
    if (!Array.isArray(offered)) {
      offered = localStorage.getItem(LS_KEYS.cars)
        ? window.EV_CATALOG.filter((c) => c.default).map((c) => c.id)
        : savedCarIds.slice();
    }
    const merged = EVLib.addNewDefaults(savedCarIds, FULL_CATALOG, offered);
    if (merged.ids.length !== savedCarIds.length) {
      savedCarIds = merged.ids;
      localStorage.setItem(LS_KEYS.cars, JSON.stringify(savedCarIds));
    }
    localStorage.setItem(OFFERED_LS_KEY, JSON.stringify(merged.offered));
  } catch (e) {}

  if (!savedCols.includes("fullTitle")) savedCols.unshift("fullTitle");
  if (!savedCols.includes("variant")) savedCols.splice(1, 0, "variant");

  return {
    visibleColumns: savedCols,
    selectedCarIds: savedCarIds,
    favoriteCarIds: savedFavIds,
    eurRate: savedRates.eurRate,
    otvRate: savedRates.otvRate,
    kdvRate: savedRates.kdvRate,
    tableFilter: "",
    brandFilters: loadBrandFilters(), // boş = ana tabloda araç gösterilmez
    colFilters: {}, // { kolonKey: "filtre metni" } (yalnızca ana tablo)
    colFilterKeys: [], // Filtrele alanında kutucuğu açılmış kolonlar (sırayla)
    colWidths: loadColWidths(),
    colSearch: "",
    sortKey: null,
    sortDir: "asc",
    favSortKey: null,
    favSortDir: "asc"
  };
}

let state = loadSavedState();

function persistState() {
  try {
    localStorage.setItem(LS_KEYS.cols, JSON.stringify(state.visibleColumns));
    localStorage.setItem(LS_KEYS.cars, JSON.stringify(state.selectedCarIds));
    localStorage.setItem(LS_KEYS.favs, JSON.stringify(state.favoriteCarIds));
    localStorage.setItem(LS_KEYS.rates, JSON.stringify({
      eurRate: state.eurRate,
      otvRate: state.otvRate,
      kdvRate: state.kdvRate
    }));
  } catch (e) {}
}

// Canlı kur ve vergi oranlarına göre araç finansal alanlarını hesaplama (lib.js)
function enrichCarFinancials(car) {
  return EVLib.enrichCarFinancials(car, state);
}

// =========================================================================
// 4. FORMATLAYICILAR & HÜCRE RENDER MOTORU
// =========================================================================
const fmtInt = (n) => new Intl.NumberFormat("tr-TR").format(n);
const fmtK = (n) => EVLib.formatK(n);
const fmtDec = (n) => new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n);
const normalizeTr = (s) => String(s).toLocaleLowerCase("tr-TR").trim();

function getBrandBadgeClass(brand) {
  const map = {
    MG: "bg-teal-50 text-teal-800 border-teal-300",
    Tesla: "bg-rose-50 text-rose-700 border-rose-200",
    Hyundai: "bg-sky-50 text-sky-700 border-sky-200",
    Kia: "bg-violet-50 text-violet-700 border-violet-200",
    Renault: "bg-amber-50 text-amber-800 border-amber-200",
    Volkswagen: "bg-blue-50 text-blue-800 border-blue-200",
    Skoda: "bg-emerald-50 text-emerald-800 border-emerald-200",
    BYD: "bg-red-50 text-red-800 border-red-200",
    Mercedes: "bg-zinc-100 text-zinc-800 border-zinc-300",
    BMW: "bg-sky-50 text-sky-900 border-sky-300",
    Volvo: "bg-slate-100 text-slate-800 border-slate-300",
    Peugeot: "bg-indigo-50 text-indigo-800 border-indigo-200",
    Ford: "bg-blue-50 text-blue-900 border-blue-300",
    Audi: "bg-stone-100 text-stone-800 border-stone-300",
    Porsche: "bg-yellow-50 text-yellow-900 border-yellow-300",
    Polestar: "bg-neutral-100 text-neutral-800 border-neutral-300",
    Cupra: "bg-orange-50 text-orange-900 border-orange-200",
    Zeekr: "bg-cyan-50 text-cyan-900 border-cyan-200",
    XPENG: "bg-lime-50 text-lime-900 border-lime-200",
    Toyota: "bg-rose-50 text-rose-900 border-rose-300",
    Smart: "bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200",
    Opel: "bg-yellow-50 text-yellow-800 border-yellow-200",
    Nissan: "bg-red-50 text-red-900 border-red-300",
    Mini: "bg-green-50 text-green-800 border-green-200",
    TOGG: "bg-pink-50 text-pink-800 border-pink-200"
  };
  return map[brand] || "bg-slate-50 text-slate-700 border-slate-200";
}

function sourceTooltip(row) {
  if (!row.checked) return "Henüz araştırılmadı — tüm teknik değerler tahmini";
  const names = (row.src || []).map((s) => s.name).join(", ");
  return `Kaynak: ${names} (kontrol: ${row.checked})`.replace(/"/g, "&quot;");
}

// Kaynakta bulunmayan (tahmini) değerler soluk, ≈ işaretli ve açıklamalı gösterilir.
// Sıralama ve CSV ham sayıyı kullandığı için işaret yalnızca görüntüdedir.
function renderCell(row, key, isFavTable = false) {
  const html = renderCellContent(row, key, isFavTable).replace(/<td /, `<td data-col="${key}" `);
  if (!EVLib.isEstimated(row, key)) return html;
  return html.replace(
    /<td data-col="([^"]*)" class="([^"]*)"(?: title="([^"]*)")?>/,
    (m, col, cls, title) =>
      `<td data-col="${col}" class="${cls} opacity-60" title="Tahmini değer — kaynakta bulunamadı${title ? ` (${title})` : ""}"><span class="text-slate-400 mr-0.5">≈</span>`
  );
}

function renderCellContent(row, key, isFavTable = false) {
  const stickyBg = row.isCurrent ? "bg-teal-50/95 group-hover:bg-teal-100/80" : "bg-white group-hover:bg-indigo-50/95";
  const isFavorite = state.favoriteCarIds.includes(row.id);

  if (key === "fullTitle") {
    return `
      <td class="sticky-col-1 ${stickyBg} transition-colors px-2.5 py-2.5 whitespace-nowrap">
        <div class="flex items-center gap-1">
          <span class="drag-handle text-slate-400 hover:text-indigo-600 px-1 py-0.5 rounded select-none font-bold" title="Sırayı değiştirmek için sürükleyip bırakın">⋮⋮</span>
          <button
            type="button"
            data-fav-id="${row.id}"
            title="${isFavorite ? "Favorilerden çıkar" : "Favorilere ekle"}"
            class="toggle-fav-btn text-base leading-none px-1 py-0.5 rounded transition cursor-pointer ${
              isFavorite ? "text-amber-500 hover:text-amber-600 scale-110" : "text-slate-300 hover:text-amber-400"
            }"
          >${isFavorite ? "★" : "☆"}</button>
          <button
            type="button"
            data-remove-id="${row.id}"
            data-from-fav="${isFavTable ? "1" : "0"}"
            title="${isFavTable ? "Favorilerden çıkar" : "Tablodan çıkar"}"
            class="remove-row-btn text-slate-300 hover:text-rose-600 transition p-0.5 rounded cursor-pointer"
          >✕</button>
          <span title="${sourceTooltip(row)}" class="inline-flex items-center px-2 py-0.5 rounded-md border text-xs font-semibold ${getBrandBadgeClass(row.brand)}">
            ${row.fullTitle}
          </span>
        </div>
      </td>`;
  }

  if (key === "variant") {
    return `
      <td class="sticky-col-2 sticky-shadow ${stickyBg} transition-colors px-3 py-2.5 font-medium text-slate-800 min-w-[225px]">
        <div class="flex items-center justify-between gap-2">
          <span>${row.variant}</span>
          <span class="flex items-center gap-1">
            ${row.onSale === false ? `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-200 text-slate-600" title="Almanya'da artık satılmıyor; son liste fiyatı gösteriliyor">Satışta değil</span>` : ""}
            ${row.isCurrent ? `<span class="shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-600 text-white">Mevcut Aracım</span>` : ""}
          </span>
        </div>
      </td>`;
  }

  const val = row[key];

  // Boolean rozetler
  if (typeof val === "boolean") {
    return `<td class="px-3 py-2.5 text-center whitespace-nowrap">${
      val
        ? `<span class="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">Var</span>`
        : `<span class="text-xs text-slate-400">Yok</span>`
    }</td>`;
  }

  // Özel biçimli sayısal ve metinsel kolonlar
  switch (key) {
    case "deGross":
    case "deNetEur":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-600" title="${fmtInt(val)} €">${fmtK(val)} €</td>`;
    case "deEurPerKm":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-600" title="${fmtInt(val)} €/km">${fmtK(val)} €/km</td>`;
    case "deNetTry":
    case "withOtvTry":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700" title="${fmtInt(val)} ₺">${fmtK(val)} ₺</td>`;
    case "finalTry":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-bold text-slate-900 bg-indigo-50/30" title="${fmtInt(val)} ₺">${fmtK(val)} ₺</td>`;
    case "pricePerKm": {
      const cls = val <= 5000 ? "bg-emerald-100 text-emerald-900 font-bold" : val >= 7500 ? "bg-orange-50 text-orange-800 font-semibold" : "text-slate-800 font-semibold";
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums bg-emerald-50/25"><span class="px-2 py-0.5 rounded-md ${cls}" title="${fmtInt(val)} ₺/km">${fmtK(val)} ₺/km</span></td>`;
    }
    case "pricePerEvdbKm":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700 font-medium" title="${fmtInt(val)} ₺/km">${fmtK(val)} ₺/km</td>`;
    case "evdbRange":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-bold text-sky-900 bg-sky-50/30">${fmtInt(val)} km</td>`;
    case "wltp":
    case "coldCity":
    case "coldHighway":
    case "coldCombined":
    case "mildCity":
    case "mildHighway":
    case "mildCombined":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} km</td>`;
    case "charge15Min":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-semibold text-cyan-900 bg-cyan-50/30">${fmtInt(val)} km</td>`;
    case "oneStopRange":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-bold text-teal-900 bg-teal-50/30">${fmtInt(val)} km</td>`;
    case "batNet":
    case "batGross":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-800 font-medium">${fmtDec(val)} kWh</td>`;
    case "dcMax":
    case "dcAvg":
    case "acMax":
    case "powerKw":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-800 font-medium">${fmtInt(val)} kW</td>`;
    case "dc10to80": {
      const cls = val <= 20 ? "bg-emerald-100 text-emerald-900 font-bold" : "text-slate-700";
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums"><span class="px-2 py-0.5 rounded-md ${cls}">${fmtInt(val)} dk</span></td>`;
    }
    case "evdbKmPerMin":
    case "charge15KmPerMin":
    case "wltpKmPerMin":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtDec(val)} km/dk</td>`;
    case "dcSpeedKmH":
    case "acSpeedKmH":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} km/sa</td>`;
    case "roadtripScore":
      return `<td class="px-3 py-2.5 text-center whitespace-nowrap font-bold text-amber-600">${fmtDec(val)} / 5 ★</td>`;
    case "consumption":
    case "wltpCons":
    case "coldCons":
    case "mildCons":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} Wh/km</td>`;
    case "co2":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-emerald-700 font-medium">0 g/km</td>`;
    case "powerHp":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-semibold text-slate-800">${fmtInt(val)} hp</td>`;
    case "torque":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} Nm</td>`;
    case "accel":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums font-semibold text-slate-800">${fmtDec(val)} sn</td>`;
    case "topSpeed":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} km/s</td>`;
    case "trunk":
    case "frunk":
    case "trunkFold":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums ${val === 0 ? "text-slate-400" : "font-semibold text-slate-800"} bg-amber-50/20">${fmtInt(val)} L</td>`;
    case "weight":
    case "maxWeight":
    case "towBraked":
    case "towUnbraked":
    case "roofLoad":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} kg</td>`;
    case "wheelbase":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtInt(val)} mm</td>`;
    case "turnCircle":
      return `<td class="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">${fmtDec(val)} m</td>`;
    case "arch":
      return `<td class="px-3 py-2.5 text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded-md border text-xs ${val === "800V" ? "bg-indigo-100 text-indigo-800 border-indigo-200 font-bold" : "bg-slate-100 text-slate-700 border-slate-200"}">${val}</span></td>`;
    case "chem":
      return `<td class="px-3 py-2.5 text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded-md text-xs font-semibold ${val === "LFP" ? "bg-emerald-50 text-emerald-800 border border-emerald-200" : "bg-slate-100 text-slate-700"}">${val}</span></td>`;
    case "drive":
      return `<td class="px-3 py-2.5 text-center whitespace-nowrap"><span class="px-2 py-0.5 rounded-md text-xs font-semibold ${val === "AWD" ? "bg-amber-100 text-amber-900" : val === "RWD" ? "bg-blue-50 text-blue-800" : "bg-slate-100 text-slate-700"}">${val}</span></td>`;
    default:
      return `<td class="px-3 py-2.5 text-center whitespace-nowrap text-slate-700">${val}</td>`;
  }
}

// =========================================================================
// 5. KATALOG ARAMA & TABLOYA ARAÇ EKLEME / ÇIKARMA SİSTEMİ
// =========================================================================
function renderCatalogDropdown(queryText = "") {
  const m = EVLib.estMark;
  const dropdown = document.getElementById("catalogDropdown");
  const q = normalizeTr(queryText);

  const matches = FULL_CATALOG.filter((car) => {
    if (!q) return true;
    const hay = normalizeTr(`${car.brand} ${car.model} ${car.variant} ${car.body} ${car.arch} ${car.chem} ${car.drive}`);
    return hay.includes(q);
  });

  if (matches.length === 0) {
    dropdown.innerHTML = `<div class="p-4 text-xs text-slate-500 text-center">Katalogda "${queryText}" ile eşleşen araç bulunamadı.</div>`;
    dropdown.classList.remove("hidden");
    return;
  }

  const selectedSet = new Set(state.selectedCarIds);

  dropdown.innerHTML = matches
    .slice(0, 40)
    .map((car) => {
      const isAdded = selectedSet.has(car.id);
      return `
        <div class="flex items-center justify-between gap-3 px-4 py-2.5 hover:bg-slate-50 transition">
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="px-2 py-0.5 rounded text-[11px] font-bold border ${getBrandBadgeClass(car.brand)}">${car.fullTitle}</span>
              <span class="text-xs sm:text-sm font-semibold text-slate-800 truncate">${car.variant}</span>
            </div>
            <div class="text-[11px] text-slate-500 mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <span>DE Brüt: <strong>${m(car, "deGross")}${fmtK(car.deGross)} €</strong></span>
              <span>EVDB Menzil: <strong class="text-sky-700">${m(car, "evdbRange")}${car.evdbRange} km</strong></span>
              <span>Batarya: <strong>${m(car, "batNet")}${car.batNet} kWh</strong> (${m(car, "chem")}${car.chem})</span>
              <span>DC: <strong>${m(car, "dcMax")}${car.dcMax} kW</strong> (${m(car, "dc10to80")}${car.dc10to80} dk)</span>
              <span>15 Dk: <strong>+${m(car, "charge15Min")}${car.charge15Min} km</strong></span>
            </div>
          </div>
          <button
            type="button"
            data-toggle-car-id="${car.id}"
            class="toggle-catalog-car-btn shrink-0 px-3 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              isAdded
                ? "bg-emerald-50 text-emerald-700 border border-emerald-300 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300"
                : "bg-indigo-600 text-white hover:bg-indigo-700 shadow-2xs"
            }"
          >
            ${isAdded ? "✓ Tabloda (Çıkar)" : "+ Tabloya Ekle"}
          </button>
        </div>
      `;
    })
    .join("");

  dropdown.classList.remove("hidden");

  dropdown.querySelectorAll(".toggle-catalog-car-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = Number(btn.getAttribute("data-toggle-car-id"));
      toggleCarInTable(id);
      renderCatalogDropdown(document.getElementById("catalogSearchInput").value);
    });
  });
}

function toggleCarInTable(carId) {
  if (state.selectedCarIds.includes(carId)) {
    state.selectedCarIds = state.selectedCarIds.filter((id) => id !== carId);
  } else {
    // Yeni eklenen aracı mevcut aracın (en üstteyse) hemen altına veya en üste ekle
    if (state.selectedCarIds[0] === CURRENT_CAR_ID) {
      state.selectedCarIds.splice(1, 0, carId);
    } else {
      state.selectedCarIds.unshift(carId);
    }
  }
  persistState();
  renderAllTables();
}

function toggleFavoriteCar(carId) {
  if (state.favoriteCarIds.includes(carId)) {
    state.favoriteCarIds = state.favoriteCarIds.filter((id) => id !== carId);
  } else {
    if (carId === CURRENT_CAR_ID) {
      state.favoriteCarIds.unshift(carId);
    } else if (state.favoriteCarIds[0] === CURRENT_CAR_ID) {
      state.favoriteCarIds.splice(1, 0, carId);
    } else {
      state.favoriteCarIds.unshift(carId);
    }
    state.favoriteCarIds = ensureCurrentCarTop(state.favoriteCarIds);
  }
  persistState();
  renderAllTables();
}

function reorderIdList(list, draggedId, targetId, insertAfter) {
  if (draggedId === targetId) return list;
  const arr = [...list];
  const fromIndex = arr.indexOf(draggedId);
  if (fromIndex === -1) return arr;
  arr.splice(fromIndex, 1);
  let toIndex = arr.indexOf(targetId);
  if (toIndex === -1) return arr;
  if (insertAfter) toIndex += 1;
  arr.splice(toIndex, 0, draggedId);
  return arr;
}

// =========================================================================
// 6. TABLO FİLTRELEME, SIRALAMA, SÜRÜKLE-BIRAK & ÇİZİM MOTORU
// =========================================================================
function activeFilterCount() {
  return Object.entries(state.colFilters).filter(([k, v]) => v && state.visibleColumns.includes(k)).length;
}

function renderDynamicBrandFilters(activeCars) {
  const container = document.getElementById("dynamicBrandFilters");
  const brandCounts = {};
  activeCars.forEach((c) => {
    brandCounts[c.brand] = (brandCounts[c.brand] || 0) + 1;
  });
  const brands = Object.keys(brandCounts).sort((a, b) => a.localeCompare(b, "tr"));
  // Tablodaki araç listesinde artık olmayan markalar gösterimde yok sayılır (kayıtlı seçim korunur).
  const sel = state.brandFilters.filter((b) => brandCounts[b]);
  const allSelected = brands.length > 0 && sel.length === brands.length;
  const selCount = activeCars.filter((c) => sel.includes(c.brand)).length;
  const label = sel.length === 0 ? "Seçiniz" : allSelected ? `Tüm markalar (${selCount})` : sel.length <= 2 ? `${sel.join(", ")} (${selCount})` : `${sel.length} marka (${selCount})`;
  const wasOpen = !document.getElementById("brandMenu")?.classList.contains("hidden") && document.getElementById("brandMenu");

  container.innerHTML = `
    <div class="relative inline-block">
      <button type="button" id="brandMenuBtn" class="whitespace-nowrap inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-xl border transition ${
        sel.length ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
      }">
        <span>Marka: ${escapeHtml(label)}</span><span class="text-[10px]">▼</span>
      </button>
      <div id="brandMenu" class="${wasOpen ? "" : "hidden"} absolute z-50 mt-1 w-64 max-h-80 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 text-sm">
        <button type="button" data-brand-all class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 font-semibold ${allSelected ? "text-indigo-700" : "text-slate-700"}">
          ${allSelected ? "Seçimi temizle" : `Tüm markaları seç (${activeCars.length})`}
        </button>
        <div class="my-1 border-t border-slate-100"></div>
        ${brands
          .map(
            (b) => `<label class="flex items-center gap-2 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
              <input type="checkbox" data-brand="${escapeHtml(b)}" ${sel.includes(b) ? "checked" : ""} class="rounded border-slate-300" />
              <span class="flex-1">${escapeHtml(b)}</span><span class="text-xs text-slate-400">${brandCounts[b]}</span>
            </label>`
          )
          .join("")}
      </div>
    </div>
`;

  const menu = document.getElementById("brandMenu");
  document.getElementById("brandMenuBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    menu.classList.toggle("hidden");
  });
  menu.addEventListener("click", (e) => e.stopPropagation());
  menu.querySelector("[data-brand-all]").addEventListener("click", () => {
    setBrandFilters(allSelected ? [] : brands);
    renderAllTables();
  });
  menu.querySelectorAll("input[data-brand]").forEach((cb) =>
    cb.addEventListener("change", () => {
      const b = cb.getAttribute("data-brand");
      setBrandFilters(cb.checked ? [...state.brandFilters.filter((x) => x !== b), b] : state.brandFilters.filter((x) => x !== b));
      renderAllTables();
    })
  );
}

document.addEventListener("click", () => document.getElementById("brandMenu")?.classList.add("hidden"));

function sortCarList(cars, sortKey, sortDir) {
  if (!sortKey) return cars;
  const dir = sortDir === "asc" ? 1 : -1;
  const colDef = COLUMN_DEFS.find((c) => c.key === sortKey);
  const type = colDef ? colDef.type : "number";
  // Bazı kolonlar gösterilen metin yerine ayrı bir alana göre sıralanır (ör. satış dönemi → başlangıç ayı).
  if (colDef && colDef.sortKey) sortKey = colDef.sortKey;

  return [...cars].sort((a, b) => {
    if (type === "string") {
      return String(a[sortKey]).localeCompare(String(b[sortKey]), "tr", { sensitivity: "base" }) * dir;
    } else if (type === "boolean") {
      return (Number(b[sortKey]) - Number(a[sortKey])) * dir;
    } else {
      return (Number(a[sortKey]) - Number(b[sortKey])) * dir;
    }
  });
}

function getFilteredAndSortedCars() {
  const activeCars = state.selectedCarIds
    .map((id) => FULL_CATALOG.find((c) => c.id === id))
    .filter(Boolean)
    .map(enrichCarFinancials);

  renderDynamicBrandFilters(activeCars);

  const q = normalizeTr(state.tableFilter);
  let filtered = activeCars.filter((car) => {
    if (!state.brandFilters.includes(car.brand)) return false;
    for (const [key, text] of Object.entries(state.colFilters)) {
      if (!text || !state.visibleColumns.includes(key)) continue;
      const def = COLUMN_DEFS.find((c) => c.key === key);
      if (def && !EVLib.matchColumnFilter(car[key], text, def.type)) return false;
    }
    if (!q) return true;
    const hay = normalizeTr(`${car.fullTitle} ${car.variant} ${car.arch} ${car.chem} ${car.drive} ${car.body} ${car.v2l}`);
    return hay.includes(q);
  });

  filtered = sortCarList(filtered, state.sortKey, state.sortDir);
  return { filtered, totalActive: activeCars.length };
}

function getFavoriteCarsSorted() {
  const favCars = state.favoriteCarIds
    .map((id) => FULL_CATALOG.find((c) => c.id === id))
    .filter(Boolean)
    .map(enrichCarFinancials);
  return sortCarList(favCars, state.favSortKey, state.favSortDir);
}

function bindRowInteractionsAndDragDrop(tbodyEl, isFavTable) {
  // Favori yıldız butonları
  tbodyEl.querySelectorAll(".toggle-fav-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = Number(btn.getAttribute("data-fav-id"));
      toggleFavoriteCar(id);
    });
  });

  // Satır çıkarma butonları
  tbodyEl.querySelectorAll(".remove-row-btn").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const id = Number(btn.getAttribute("data-remove-id"));
      const fromFav = btn.getAttribute("data-from-fav") === "1";
      if (fromFav) {
        toggleFavoriteCar(id);
      } else {
        toggleCarInTable(id);
      }
    });
  });

  // Sürükle-Bırak (Drag & Drop) satır sıralama
  let draggedId = null;
  const rows = tbodyEl.querySelectorAll("tr[data-car-id]");

  rows.forEach((tr) => {
    tr.addEventListener("dragstart", (e) => {
      draggedId = Number(tr.getAttribute("data-car-id"));
      tr.classList.add("dragging-row");
      if (e.dataTransfer) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(draggedId));
      }
    });

    tr.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      const targetId = Number(tr.getAttribute("data-car-id"));
      if (draggedId === null || draggedId === targetId) return;

      const rect = tr.getBoundingClientRect();
      const isAfter = e.clientY - rect.top > rect.height / 2;
      tr.classList.remove("drag-over-top", "drag-over-bottom");
      tr.classList.add(isAfter ? "drag-over-bottom" : "drag-over-top");
    });

    tr.addEventListener("dragleave", () => {
      tr.classList.remove("drag-over-top", "drag-over-bottom");
    });

    tr.addEventListener("drop", (e) => {
      e.preventDefault();
      tr.classList.remove("drag-over-top", "drag-over-bottom");
      const targetId = Number(tr.getAttribute("data-car-id"));
      if (draggedId === null || draggedId === targetId) return;

      const rect = tr.getBoundingClientRect();
      const isAfter = e.clientY - rect.top > rect.height / 2;

      if (isFavTable) {
        // Eğer kolon sıralaması aktifken sürükle-bırak yapılırsa mevcut görünen sırayı baz alıp manuel moda geç
        if (state.favSortKey) {
          const currentVisualIds = getFavoriteCarsSorted().map((c) => c.id);
          state.favoriteCarIds = reorderIdList(currentVisualIds, draggedId, targetId, isAfter);
          state.favSortKey = null;
        } else {
          state.favoriteCarIds = reorderIdList(state.favoriteCarIds, draggedId, targetId, isAfter);
        }
      } else {
        if (state.sortKey) {
          const currentVisualIds = getFilteredAndSortedCars().filtered.map((c) => c.id);
          const remainingIds = state.selectedCarIds.filter((id) => !currentVisualIds.includes(id));
          state.selectedCarIds = [...reorderIdList(currentVisualIds, draggedId, targetId, isAfter), ...remainingIds];
          state.sortKey = null;
        } else {
          state.selectedCarIds = reorderIdList(state.selectedCarIds, draggedId, targetId, isAfter);
        }
      }

      persistState();
      renderAllTables();
    });

    tr.addEventListener("dragend", () => {
      draggedId = null;
      rows.forEach((r) => r.classList.remove("dragging-row", "drag-over-top", "drag-over-bottom"));
    });
  });
}

function renderTableHeader(theadEl, activeDefs, currentSortKey, currentSortDir, onSortClick) {
  theadEl.innerHTML = `<tr class="border-b border-slate-200 text-slate-700 text-xs font-semibold select-none">${activeDefs
    .map((col) => {
      const isSorted = currentSortKey === col.key;
      const icon = isSorted ? (currentSortDir === "asc" ? "▲" : "▼") : "⇅";
      const iconCls = isSorted ? "text-indigo-600" : "text-slate-400";
      const bg = isSorted ? "bg-slate-200/90" : col.thBg || "bg-slate-100";
      let sticky = "";
      if (col.key === "fullTitle") sticky = "sticky-col-1 bg-slate-100";
      if (col.key === "variant") sticky = "sticky-col-2 sticky-shadow bg-slate-100 min-w-[225px]";
      const align = col.align === "right" ? "justify-end text-right" : col.align === "center" ? "justify-center text-center" : "justify-start text-left";

      return `
        <th data-key="${col.key}" data-col="${col.key}" class="sortable-th ${sticky ? "" : "relative"} cursor-pointer hover:bg-slate-200/80 transition px-3 py-3 whitespace-nowrap ${bg} ${sticky}">
          <div class="flex items-center gap-1.5 ${align}">
            <span class="th-label">${col.headerHTML}</span>
            <span class="${iconCls} text-[10px]">${icon}</span>
          </div>
          <span class="col-resizer" data-resize="${col.key}" title="Genişliği değiştirmek için sürükleyin (çift tık: sıfırla)"></span>
        </th>`;
    })
    .join("")}</tr>`;

  theadEl.querySelectorAll(".sortable-th").forEach((th) => {
    th.addEventListener("click", () => onSortClick(th.getAttribute("data-key")));
  });
  bindColumnResizers(theadEl);
}

// ---- Kolon filtreleri (ana tablo) ----
const FILTER_PLACEHOLDER = { number: "örn. >400", boolean: "var / yok", string: "içerir…" };

// Filtrele alanı: kullanıcının seçtiği kolonlar için filtre kutucukları ("+ Kolon filtresi").
const FILTER_HELP = "Sayı: >400, >=400, <40.000, 300-500 veya tam değer · Metin: içerir · Var/yok: var / yok";
function renderColFilterChips(activeDefs) {
  const host = document.getElementById("colFilterChips");
  if (!host) return;
  if (sliderDragging) return; // Sürükleme sırasında çubuğu yeniden çizme (tutamaç elden kaçmasın)
  const visible = new Set(activeDefs.map((c) => c.key));
  // Çubuk sınırları: marka seçimine uyan tablodaki araçlar (kolon filtrelerinden önce)
  const pool = state.selectedCarIds
    .map((id) => FULL_CATALOG.find((c) => c.id === id))
    .filter((c) => c && state.brandFilters.includes(c.brand))
    .map(enrichCarFinancials);
  const boundsFor = (key) => EVLib.numericBounds(pool.map((c) => c[key]));
  const chips = state.colFilterKeys.filter((k) => visible.has(k));
  const addable = activeDefs.filter((c) => !chips.includes(c.key));
  const wasOpen = document.getElementById("colFilterAddMenu") && !document.getElementById("colFilterAddMenu").classList.contains("hidden");

  host.innerHTML = `
    ${chips
      .map((key) => {
        const col = activeDefs.find((c) => c.key === key);
        const val = state.colFilters[key] || "";
        const b = col.type === "number" ? boundsFor(key) : null;
        let slider = "";
        if (b && b.max > b.min) {
          const p = EVLib.parseRangeFilter(val) || [null, null];
          const clamp = (x, d) => (x == null || isNaN(x) ? d : Math.min(b.max, Math.max(b.min, x)));
          const lo = clamp(p[0], b.min);
          const hi = clamp(p[1], b.max);
          const attrs = `min="${b.min}" max="${b.max}" step="${b.step}" data-slider="${key}" data-decimals="${b.decimals}"`;
          slider = `<div class="dual-range" title="Sürükleyerek aralık seçin">
              <div class="dual-range-track"></div>
              <div class="dual-range-fill" style="left:${((lo - b.min) / (b.max - b.min)) * 100}%;right:${100 - ((hi - b.min) / (b.max - b.min)) * 100}%"></div>
              <input type="range" ${attrs} data-end="lo" value="${lo}" aria-label="${escapeHtml(col.label)} alt sınır" />
              <input type="range" ${attrs} data-end="hi" value="${hi}" aria-label="${escapeHtml(col.label)} üst sınır" />
            </div>`;
        }
        return `<div class="inline-flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-xl border ${val ? "bg-indigo-50 border-indigo-300" : "bg-white border-slate-300"}">
          <span class="text-xs font-semibold text-slate-700 whitespace-nowrap">${escapeHtml(col.label)}</span>${slider}
          <input type="text" data-filter="${key}" value="${escapeHtml(val)}" placeholder="${FILTER_PLACEHOLDER[col.type] || "içerir…"}" title="${FILTER_HELP}"
            class="w-24 px-2 py-0.5 text-xs border border-slate-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-indigo-400" />
          <button type="button" data-remove-filter="${key}" title="Bu filtreyi kaldır" class="px-1.5 text-slate-400 hover:text-rose-600">✕</button>
        </div>`;
      })
      .join("")}
    <div class="relative">
      <button type="button" id="colFilterAddBtn" class="whitespace-nowrap inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl border border-dashed border-slate-400 bg-white text-slate-700 hover:bg-slate-50">
        + Kolon filtresi
      </button>
      <div id="colFilterAddMenu" class="${wasOpen ? "" : "hidden"} absolute z-50 mt-1 w-72 max-h-80 overflow-y-auto bg-white border border-slate-200 rounded-xl shadow-lg p-1.5 text-sm">
        ${
          addable.length
            ? addable.map((c) => `<button type="button" data-add-filter="${c.key}" class="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 text-slate-700">${escapeHtml(c.label)}</button>`).join("")
            : `<div class="px-2.5 py-2 text-xs text-slate-400">Tablodaki tüm kolonlar için filtre eklendi.</div>`
        }
      </div>
    </div>
    ${chips.length ? `<button type="button" id="clearColFiltersBtn" class="whitespace-nowrap px-2.5 py-1.5 text-xs font-semibold rounded-xl bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100">Filtreleri temizle</button>` : ""}`;

  const menu = document.getElementById("colFilterAddMenu");
  document.getElementById("colFilterAddBtn").addEventListener("click", (e) => {
    e.stopPropagation();
    menu.classList.toggle("hidden");
  });
  menu.addEventListener("click", (e) => e.stopPropagation());
  menu.querySelectorAll("[data-add-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      const key = b.getAttribute("data-add-filter");
      state.colFilterKeys = [...state.colFilterKeys, key];
      menu.classList.add("hidden");
      renderAllTables();
      document.querySelector(`#colFilterChips input[data-filter="${key}"]`)?.focus();
    })
  );
  host.querySelectorAll("[data-remove-filter]").forEach((b) =>
    b.addEventListener("click", () => {
      const key = b.getAttribute("data-remove-filter");
      state.colFilterKeys = state.colFilterKeys.filter((k) => k !== key);
      delete state.colFilters[key];
      renderAllTables();
    })
  );
  document.getElementById("clearColFiltersBtn")?.addEventListener("click", () => {
    state.colFilterKeys = [];
    state.colFilters = {};
    renderAllTables();
  });
  bindFilterRow(host);
  bindRangeSliders(host);
}

// Çift tutamaçlı kaydırma çubuğu: sürüklerken metin kutusu ve tablo canlı güncellenir.
let sliderDragging = false;
let sliderTimer = null;
function bindRangeSliders(host) {
  host.querySelectorAll(".dual-range").forEach((wrap) => {
    const [loEl, hiEl] = wrap.querySelectorAll("input[type=range]");
    const key = loEl.dataset.slider;
    const dec = Number(loEl.dataset.decimals);
    const min = Number(loEl.min);
    const max = Number(loEl.max);
    const fill = wrap.querySelector(".dual-range-fill");
    const text = host.querySelector(`input[data-filter="${key}"]`);
    // Tutamaçlar en sağda üst üste gelince alt sınır tutamacı üstte kalsın ki geri çekilebilsin.
    const setZ = () => (loEl.style.zIndex = Number(loEl.value) >= max ? "3" : "");
    setZ();
    const update = (moved) => {
      let lo = Number(loEl.value);
      let hi = Number(hiEl.value);
      if (lo > hi) {
        if (moved === loEl) loEl.value = lo = hi;
        else hiEl.value = hi = lo;
      }
      setZ();
      fill.style.left = `${((lo - min) / (max - min)) * 100}%`;
      fill.style.right = `${100 - ((hi - min) / (max - min)) * 100}%`;
      const full = lo <= min && hi >= max;
      const f = full ? "" : EVLib.formatRangeFilter(lo, hi, dec);
      if (text) text.value = f;
      if (f) state.colFilters[key] = f;
      else delete state.colFilters[key];
      clearTimeout(sliderTimer);
      sliderTimer = setTimeout(renderAllTables, 60);
    };
    [loEl, hiEl].forEach((el) => {
      el.addEventListener("pointerdown", () => (sliderDragging = true));
      el.addEventListener("input", () => update(el));
      el.addEventListener("change", () => {
        sliderDragging = false;
        clearTimeout(sliderTimer);
        renderAllTables();
      });
      el.addEventListener("click", (e) => e.stopPropagation());
    });
  });
}
document.addEventListener("pointerup", () => {
  if (sliderDragging) {
    sliderDragging = false;
    renderAllTables();
  }
});

document.addEventListener("click", () => document.getElementById("colFilterAddMenu")?.classList.add("hidden"));

let filterTimer = null;
function bindFilterRow(rootEl) {
  rootEl.querySelectorAll("input[data-filter]").forEach((inp) => {
    inp.addEventListener("click", (e) => e.stopPropagation());
    inp.addEventListener("input", () => {
      const key = inp.getAttribute("data-filter");
      if (inp.value.trim()) state.colFilters[key] = inp.value;
      else delete state.colFilters[key];
      clearTimeout(filterTimer);
      filterTimer = setTimeout(() => {
        const pos = inp.selectionStart;
        renderAllTables();
        const again = document.querySelector(`#colFilterChips input[data-filter="${key}"]`);
        if (again) {
          again.focus();
          again.setSelectionRange(pos, pos);
        }
      }, 200);
    });
  });
}

// ---- Kolon genişliği (iki tablo ortak, kalıcı) ----

function loadColWidths() {
  try {
    const o = JSON.parse(localStorage.getItem(COLWIDTH_LS_KEY) || "{}");
    return o && typeof o === "object" && !Array.isArray(o) ? o : {};
  } catch (e) {
    return {};
  }
}

function applyColWidths() {
  let el = document.getElementById("colWidthStyle");
  if (!el) {
    el = document.createElement("style");
    el.id = "colWidthStyle";
    document.head.appendChild(el);
  }
  const rules = Object.entries(state.colWidths)
    .filter(([k, w]) => /^[A-Za-z0-9_]+$/.test(k) && Number.isFinite(w))
    .map(
      ([k, w]) =>
        `#evTable [data-col="${k}"], #favTable [data-col="${k}"] { width:${w}px; min-width:${w}px; max-width:${w}px; overflow:hidden; text-overflow:ellipsis; }\n` +
        // Daraltılan kolonda başlık yazısı alt satıra kayar.
        `#evTable th[data-col="${k}"], #favTable th[data-col="${k}"] { white-space:normal; vertical-align:bottom; }\n` +
        `#evTable th[data-col="${k}"] .th-label, #favTable th[data-col="${k}"] .th-label { min-width:0; overflow-wrap:anywhere; }`
    );
  if (Number.isFinite(state.colWidths.fullTitle)) rules.push(`.sticky-col-2 { left: ${state.colWidths.fullTitle}px; }`);
  el.textContent = rules.join("\n");
}

function bindColumnResizers(theadEl) {
  theadEl.querySelectorAll(".col-resizer").forEach((h) => {
    h.addEventListener("click", (e) => e.stopPropagation());
    h.addEventListener("dblclick", (e) => {
      e.stopPropagation();
      delete state.colWidths[h.dataset.resize];
      saveColWidths();
    });
    h.addEventListener("mousedown", (e) => {
      e.preventDefault();
      e.stopPropagation();
      const key = h.dataset.resize;
      const startX = e.clientX;
      const startW = h.parentElement.getBoundingClientRect().width;
      document.body.classList.add("col-resizing");
      const move = (ev) => {
        state.colWidths[key] = Math.max(48, Math.round(startW + ev.clientX - startX));
        applyColWidths();
      };
      const up = () => {
        document.removeEventListener("mousemove", move);
        document.removeEventListener("mouseup", up);
        document.body.classList.remove("col-resizing");
        saveColWidths();
      };
      document.addEventListener("mousemove", move);
      document.addEventListener("mouseup", up);
    });
  });
}

function saveColWidths() {
  applyColWidths();
  try {
    localStorage.setItem(COLWIDTH_LS_KEY, JSON.stringify(state.colWidths));
  } catch (e) {}
}

function renderFavoritesTable(activeDefs) {
  const favThead = document.getElementById("favTableHead");
  const favTbody = document.getElementById("favTableBody");
  const favWrapper = document.getElementById("favTableWrapper");
  const favEmpty = document.getElementById("favEmptyState");

  const favCars = getFavoriteCarsSorted();
  document.getElementById("favCountBadge").textContent = `${favCars.length}`;
  document.getElementById("favSectionCount").textContent = `${favCars.length} Araç`;

  const favSortLabel = document.getElementById("favSortLabel");
  if (!state.favSortKey) {
    favSortLabel.textContent = "Sıralama: Manuel (Sürükle-Bırak)";
  } else {
    const d = COLUMN_DEFS.find((c) => c.key === state.favSortKey);
    favSortLabel.textContent = `Sıralama: ${d ? d.label : state.favSortKey} (${state.favSortDir === "asc" ? "Artan" : "Azalan"})`;
  }

  if (favCars.length === 0) {
    favWrapper.classList.add("hidden");
    favEmpty.classList.remove("hidden");
    return;
  }

  favWrapper.classList.remove("hidden");
  favEmpty.classList.add("hidden");

  renderTableHeader(favThead, activeDefs, state.favSortKey, state.favSortDir, (k) => {
    if (state.favSortKey === k) {
      state.favSortDir = state.favSortDir === "asc" ? "desc" : "asc";
    } else {
      state.favSortKey = k;
      state.favSortDir = "asc";
    }
    renderAllTables();
  });

  const activeKeys = activeDefs.map((c) => c.key);
  favTbody.innerHTML = favCars
    .map((row) => {
      const rowCls = row.isCurrent
        ? "bg-teal-50/70 hover:bg-teal-100/60 ring-1 ring-inset ring-teal-300/70"
        : "hover:bg-amber-50/40";
      return `<tr draggable="true" data-car-id="${row.id}" class="${rowCls} transition-colors group">${activeKeys.map((k) => renderCell(row, k, true)).join("")}</tr>`;
    })
    .join("");

  bindRowInteractionsAndDragDrop(favTbody, true);
}

function renderAllTables() {
  const thead = document.getElementById("evTableHead");
  const tbody = document.getElementById("evTableBody");
  const emptyState = document.getElementById("emptyState");

  const activeDefs = COLUMN_DEFS.filter((c) => state.visibleColumns.includes(c.key));

  // Favoriler tablosunu aynı aktif kolonlarla çiz
  renderFavoritesTable(activeDefs);

  // Ana tablo başlığını çiz
  renderTableHeader(thead, activeDefs, state.sortKey, state.sortDir, (k) => {
    if (state.sortKey === k) {
      state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
    } else {
      state.sortKey = k;
      state.sortDir = "asc";
    }
    renderAllTables();
  });
  renderColFilterChips(activeDefs);
  applyColWidths();

  const { filtered } = getFilteredAndSortedCars();

  document.getElementById("visibleCount").textContent = `${filtered.length} / ${FULL_CATALOG.length}`;
  document.getElementById("activeColCount").textContent = `${activeDefs.length} / ${COLUMN_DEFS.length}`;
  document.getElementById("badgeColCount").textContent = `${activeDefs.length}`;

  const sortLabel = document.getElementById("activeSortLabel");
  if (!state.sortKey) {
    sortLabel.textContent = "Sıralama: Manuel (Sürükle-Bırak)";
  } else {
    const d = COLUMN_DEFS.find((c) => c.key === state.sortKey);
    sortLabel.textContent = `Sıralama: ${d ? d.label : state.sortKey} (${state.sortDir === "asc" ? "Artan" : "Azalan"})`;
  }

  if (filtered.length === 0) {
    tbody.innerHTML = "";
    const noBrand = state.brandFilters.length === 0;
    document.getElementById("emptyStateTitle").textContent = noBrand ? "Araçları görmek için marka seçin." : "Tabloda gösterilecek araç bulunamadı.";
    document.getElementById("emptyStateHint").textContent = noBrand
      ? 'Tablonun üstündeki "Marka" menüsünden bir veya birden fazla marka işaretleyin.'
      : 'Yukarıdaki "EV-Database Katalogda Ara" kutusundan araç ekleyebilir veya filtreleri temizleyebilirsiniz.';
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");
  const activeKeys = activeDefs.map((c) => c.key);

  tbody.innerHTML = filtered
    .map((row) => {
      const rowCls = row.isCurrent
        ? "bg-teal-50/60 hover:bg-teal-100/60 ring-1 ring-inset ring-teal-300/70"
        : "hover:bg-indigo-50/40";
      return `<tr draggable="true" data-car-id="${row.id}" class="${rowCls} transition-colors group">${activeKeys.map((k) => renderCell(row, k, false)).join("")}</tr>`;
    })
    .join("");

  bindRowInteractionsAndDragDrop(tbody, false);
}

// =========================================================================
// 7. 56 KOLONLUK ÖZELLEŞTİRME PANELİ (KATEGORİ & ARAMA)
// =========================================================================
function renderColumnCustomizer() {
  const grid = document.getElementById("columnCategoriesGrid");
  const q = normalizeTr(state.colSearch);

  const categories = [
    "Fiyat & Vergi",
    "Gerçek Menzil (EVDB)",
    "Batarya & Mimari",
    "Hızlı Şarj & Uzun Yol",
    "AC Şarj & V2X",
    "Enerji Tüketimi",
    "Performans & Aktarma",
    "Boyut, Bagaj & Çeki"
  ];

  grid.innerHTML = categories
    .map((cat) => {
      const cols = COLUMN_DEFS.filter((c) => c.category === cat && (!q || normalizeTr(c.label).includes(q)));
      if (cols.length === 0) return "";

      const allChecked = cols.every((c) => state.visibleColumns.includes(c.key));

      return `
        <div class="bg-white border border-slate-200/90 rounded-xl p-3 flex flex-col">
          <div class="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
            <span class="text-[11px] font-bold uppercase tracking-wider text-indigo-700">${cat}</span>
            <button type="button" data-cat-toggle="${cat}" class="cat-toggle-btn text-[11px] font-semibold text-indigo-600 hover:underline">
              ${allChecked ? "Kaldır" : "Tümü"}
            </button>
          </div>
          <div class="space-y-0.5 max-h-56 overflow-y-auto custom-scrollbar pr-1">
            ${cols
              .map((col) => {
                const checked = state.visibleColumns.includes(col.key) ? "checked" : "";
                return `
                  <label class="flex items-start gap-2 p-1 rounded-lg hover:bg-slate-50 cursor-pointer select-none">
                    <input type="checkbox" data-col-key="${col.key}" ${checked} class="col-cb mt-0.5 w-3.5 h-3.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500" />
                    <span class="text-xs text-slate-700 leading-tight">${col.label}</span>
                  </label>`;
              })
              .join("")}
          </div>
        </div>`;
    })
    .join("");

  grid.querySelectorAll(".col-cb").forEach((cb) => {
    cb.addEventListener("change", (e) => {
      const k = e.target.getAttribute("data-col-key");
      if (e.target.checked) {
        if (!state.visibleColumns.includes(k)) state.visibleColumns.push(k);
      } else {
        state.visibleColumns = state.visibleColumns.filter((x) => x !== k);
        if (state.sortKey === k) state.sortKey = null;
      }
      persistState();
      renderColumnCustomizer();
      renderAllTables();
    });
  });

  grid.querySelectorAll(".cat-toggle-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.getAttribute("data-cat-toggle");
      const catKeys = COLUMN_DEFS.filter((c) => c.category === cat).map((c) => c.key);
      const allSelected = catKeys.every((k) => state.visibleColumns.includes(k));
      if (allSelected) {
        state.visibleColumns = state.visibleColumns.filter((k) => !catKeys.includes(k));
      } else {
        catKeys.forEach((k) => {
          if (!state.visibleColumns.includes(k)) state.visibleColumns.push(k);
        });
      }
      persistState();
      renderColumnCustomizer();
      renderAllTables();
    });
  });
}

// =========================================================================
// 7b. KULLANICI KOLON ŞABLONLARI
// =========================================================================
const PRESETS_LS_KEY = "evdb_platform_custom_presets_v1";

function loadPresets() {
  try {
    return EVLib.parsePresets(localStorage.getItem(PRESETS_LS_KEY), new Set(COLUMN_DEFS.map((c) => c.key)));
  } catch (e) {
    return [];
  }
}

function savePresets(list) {
  try {
    localStorage.setItem(PRESETS_LS_KEY, JSON.stringify(list));
  } catch (e) {}
}

// Kolon listesini uygular; sabit iki kolon her zaman başta olur.
function applyColumns(cols) {
  const rest = cols.filter((k) => k !== "fullTitle" && k !== "variant");
  state.visibleColumns = ["fullTitle", "variant", ...rest];
  if (state.sortKey && !state.visibleColumns.includes(state.sortKey)) state.sortKey = null;
  if (state.favSortKey && !state.visibleColumns.includes(state.favSortKey)) state.favSortKey = null;
  persistState();
  renderColumnCustomizer();
  renderAllTables();
}

function renderCustomPresets() {
  const box = document.getElementById("customPresets");
  const list = loadPresets();
  if (list.length === 0) {
    box.innerHTML = `<span class="text-slate-400">Henüz kayıtlı şablonun yok.</span>`;
    return;
  }
  box.innerHTML = list
    .map(
      (p, i) => `
      <span class="inline-flex items-center rounded-lg border border-emerald-300 bg-emerald-50 overflow-hidden">
        <button type="button" data-preset-idx="${i}" class="apply-custom-preset px-2.5 py-1.5 font-semibold text-emerald-900 hover:bg-emerald-100">${escapeHtml(p.name)} <span class="text-emerald-600 font-normal">(${p.cols.length})</span></button>
        <button type="button" data-preset-idx="${i}" title="Şablonu sil" class="delete-custom-preset px-1.5 py-1.5 text-emerald-500 hover:text-rose-600 hover:bg-rose-50">✕</button>
      </span>`
    )
    .join("");
  box.querySelectorAll(".apply-custom-preset").forEach((b) =>
    b.addEventListener("click", () => applyColumns(list[Number(b.dataset.presetIdx)].cols))
  );
  box.querySelectorAll(".delete-custom-preset").forEach((b) =>
    b.addEventListener("click", () => {
      savePresets(EVLib.removePreset(list, list[Number(b.dataset.presetIdx)].name));
      renderCustomPresets();
    })
  );
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

// =========================================================================
// 8. CSV DIŞA AKTARMA
// =========================================================================
function exportCurrentTableToCsv() {
  const { filtered } = getFilteredAndSortedCars();
  const activeDefs = COLUMN_DEFS.filter((c) => state.visibleColumns.includes(c.key));
  const csvContent = "\uFEFF" + EVLib.exportRows(filtered, activeDefs).join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ev_database_karsilastirma_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// =========================================================================
// 9. BAŞLATMA VE OLAY DİNLEYİCİLERİ
// =========================================================================
document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("totalCatalogCount").textContent = FULL_CATALOG.length;
  document.getElementById("defaultCarCount").textContent = DEFAULT_CAR_COUNT;

  // Kur ve Vergi inputlarını yükle
  const eurInput = document.getElementById("eurRateInput");
  const otvInput = document.getElementById("otvRateInput");
  const kdvInput = document.getElementById("kdvRateInput");

  eurInput.value = state.eurRate;
  otvInput.value = state.otvRate;
  kdvInput.value = state.kdvRate;

  const handleRateChange = () => {
    state.eurRate = Math.max(1, parseFloat(eurInput.value) || 55.51);
    state.otvRate = Math.max(0, parseFloat(otvInput.value) || 0);
    state.kdvRate = Math.max(0, parseFloat(kdvInput.value) || 0);
    persistState();
    renderAllTables();
  };

  eurInput.addEventListener("input", handleRateChange);
  otvInput.addEventListener("input", handleRateChange);
  kdvInput.addEventListener("input", handleRateChange);

  // Katalog Arama Dropdown Olayları
  const catalogInput = document.getElementById("catalogSearchInput");
  const catalogDropdown = document.getElementById("catalogDropdown");
  const browseBtn = document.getElementById("browseCatalogBtn");

  catalogInput.addEventListener("input", (e) => renderCatalogDropdown(e.target.value));
  catalogInput.addEventListener("focus", (e) => renderCatalogDropdown(e.target.value));
  browseBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    if (catalogDropdown.classList.contains("hidden")) {
      renderCatalogDropdown(catalogInput.value);
    } else {
      catalogDropdown.classList.add("hidden");
    }
  });

  document.addEventListener("click", (e) => {
    if (!document.getElementById("catalogSearchWrapper").contains(e.target)) {
      catalogDropdown.classList.add("hidden");
    }
  });

  // Katalog Toplu İşlem Butonları
  document.getElementById("loadAllCatalogBtn").addEventListener("click", () => {
    state.selectedCarIds = ensureCurrentCarTop(FULL_CATALOG.map((c) => c.id));
    persistState();
    renderAllTables();
  });

  document.getElementById("resetDefaultCarsBtn").addEventListener("click", () => {
    state.selectedCarIds = ensureCurrentCarTop(FULL_CATALOG.filter((c) => c.default).map((c) => c.id));
    state.colFilters = {};
    state.colFilterKeys = [];
    state.sortKey = null;
    persistState();
    renderAllTables();
  });

  document.getElementById("exportCsvBtn").addEventListener("click", exportCurrentTableToCsv);

  // Kolon Özelleştir Paneli
  const colPanel = document.getElementById("columnCustomizerPanel");
  document.getElementById("toggleColumnModalBtn").addEventListener("click", () => colPanel.classList.toggle("hidden"));
  document.getElementById("closeColumnPanelBtn").addEventListener("click", () => colPanel.classList.add("hidden"));

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const p = btn.getAttribute("data-preset");
      if (PRESETS[p]) applyColumns(PRESETS[p]);
    });
  });

  const presetNameInput = document.getElementById("presetNameInput");
  const saveCurrentPreset = () => {
    const name = presetNameInput.value.trim();
    if (!name) {
      presetNameInput.focus();
      return;
    }
    savePresets(EVLib.upsertPreset(loadPresets(), name, state.visibleColumns));
    presetNameInput.value = "";
    renderCustomPresets();
  };
  document.getElementById("savePresetBtn").addEventListener("click", saveCurrentPreset);
  presetNameInput.addEventListener("keydown", (e) => e.key === "Enter" && saveCurrentPreset());
  renderCustomPresets();

  const colSearchInput = document.getElementById("columnSearchInput");
  const clearColSearchBtn = document.getElementById("clearColSearchBtn");
  colSearchInput.addEventListener("input", (e) => {
    state.colSearch = e.target.value;
    clearColSearchBtn.classList.toggle("hidden", !state.colSearch);
    renderColumnCustomizer();
  });
  clearColSearchBtn.addEventListener("click", () => {
    state.colSearch = "";
    colSearchInput.value = "";
    clearColSearchBtn.classList.add("hidden");
    renderColumnCustomizer();
  });

  document.getElementById("resetSortBtn").addEventListener("click", () => {
    state.sortKey = null;
    state.sortDir = "asc";
    renderAllTables();
  });

  document.getElementById("resetFavSortBtn").addEventListener("click", () => {
    state.favSortKey = null;
    state.favSortDir = "asc";
    renderAllTables();
  });

  document.getElementById("pinCurrentMainBtn").addEventListener("click", () => {
    if (!state.selectedCarIds.includes(CURRENT_CAR_ID)) {
      state.selectedCarIds.unshift(CURRENT_CAR_ID);
    } else {
      state.selectedCarIds = ensureCurrentCarTop(state.selectedCarIds);
    }
    state.sortKey = null;
    persistState();
    renderAllTables();
  });

  document.getElementById("pinCurrentFavBtn").addEventListener("click", () => {
    if (state.favoriteCarIds.includes(CURRENT_CAR_ID)) {
      state.favoriteCarIds = ensureCurrentCarTop(state.favoriteCarIds);
      state.favSortKey = null;
      persistState();
      renderAllTables();
    }
  });

  // İlk Çizim
  renderColumnCustomizer();
  renderAllTables();
});
