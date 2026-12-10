// EV modülünün saf hesap fonksiyonları. Tarayıcıda window.EVLib, Node'da module.exports.
(function (root) {
  // Kaynakta yoksa EVDB menzilinden kaba çarpanlarla türetilen hava kırılımları (tahmini).
  const WEATHER_FALLBACK = {
    coldCity: 0.90,
    coldHighway: 0.68,
    coldCombined: 0.78,
    mildCity: 1.42,
    mildHighway: 0.94,
    mildCombined: 1.15
  };

  // Ham katalog kaydından tabloda kullanılan türetilmiş alanları üretir.
  // car.est: kaynakta bulunmayan (tahmini/türetilmiş) alan anahtarları.
  // Kimlik/meta alanları; bunların dışındaki her ham alan teknik veridir.
  const META_KEYS = new Set(["id", "brand", "model", "variant", "default", "isCurrent", "src", "checked", "est", "onSale", "availFrom", "availTo"]);

  function currentYearMonth() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  }

  // "YYYY-MM" → "MM/YYYY"
  const ym = (s) => `${s.slice(5, 7)}/${s.slice(0, 4)}`;

  function formatSalesPeriod(availFrom, availTo) {
    if (!availFrom) return "Bilinmiyor";
    return availTo ? `${ym(availFrom)} – ${ym(availTo)}` : `${ym(availFrom)}'dan beri`;
  }

  function buildCatalog(raw, today = currentYearMonth()) {
    return raw.map((car) => {
      const est = new Set(car.est || []);
      // Henüz araştırılmamış (kontrol tarihi olmayan) kayıtta tüm teknik alanlar tahminidir.
      if (!car.checked) Object.keys(car).forEach((k) => META_KEYS.has(k) || est.add(k));
      const out = { ...car, fullTitle: `${car.brand} ${car.model}`, co2: 0 };

      for (const [key, factor] of Object.entries(WEATHER_FALLBACK)) {
        if (car[key] == null) {
          out[key] = Math.round(car.evdbRange * factor);
          est.add(key);
        }
      }

      const perKm = (range) => Math.round((car.batNet * 1000) / range);
      out.consumption = perKm(car.evdbRange);
      out.coldCons = perKm(out.coldCombined);
      out.mildCons = perKm(out.mildCombined);
      if (est.has("evdbRange") || est.has("batNet")) est.add("consumption");
      if (est.has("coldCombined") || est.has("batNet")) est.add("coldCons");
      if (est.has("mildCombined") || est.has("batNet")) est.add("mildCons");

      out.dcSpeedKmH = Math.round((car.evdbRange * 0.70) / (car.dc10to80 / 60));
      out.acSpeedKmH = Math.round(car.evdbRange / (parseFloat(car.acTime) || 8));
      if (est.has("evdbRange") || est.has("dc10to80")) est.add("dcSpeedKmH");
      if (est.has("evdbRange") || est.has("acTime")) est.add("acSpeedKmH");

      // 1 dakikada kazanılan menzil = menzilin %70i (%10→%80 şarjda eklenen) / %10-80 süre (dk)
      const perMin = (range) => (car.dc10to80 > 0 ? Math.round(((range * 0.7) / car.dc10to80) * 10) / 10 : null);
      out.evdbKmPerMin = perMin(car.evdbRange);
      out.wltpKmPerMin = perMin(car.wltp);
      if (est.has("evdbRange") || est.has("dc10to80")) est.add("evdbKmPerMin");
      if (est.has("wltp") || est.has("dc10to80")) est.add("wltpKmPerMin");
      // 15 dk şarjda eklenen menzilin dakika başına karşılığı
      out.charge15KmPerMin = car.charge15Min > 0 ? Math.round((car.charge15Min / 15) * 10) / 10 : null;
      if (est.has("charge15Min")) est.add("charge15KmPerMin");

      out.salesPeriod = formatSalesPeriod(car.availFrom, car.availTo);
      out.salesSortKey = car.availFrom || "9999-99";
      if (!car.availFrom) est.add("salesPeriod");
      // Satış dönemi biliniyorsa satış durumu her zaman ondan türetilir.
      if (car.availFrom) out.onSale = !(car.availTo && car.availTo < today);

      out.est = [...est];
      return out;
    });
  }

  function isEstimated(car, key) {
    return Array.isArray(car.est) && car.est.includes(key);
  }

  // Metin içinde değerin önüne konacak işaret ("≈" veya "").
  function estMark(car, key) {
    return isEstimated(car, key) ? "≈" : "";
  }

  // CSV satırları (başlık + veri); hücreler ham değerdir, biçim ve ≈ işareti içermez.
  function exportRows(cars, defs) {
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = defs.map((c) => q(c.label)).join(";");
    const rows = cars.map((row) =>
      defs
        .map((c) => {
          const v = row[c.key];
          return q(typeof v === "boolean" ? (v ? "Var" : "Yok") : v);
        })
        .join(";")
    );
    return [header, ...rows];
  }

  // Kur ve vergi oranlarına göre fiyat alanlarını hesaplar.
  // Ara değerler yuvarlanmadan zincirlenir; yalnızca gösterilen her alan ayrı yuvarlanır.
  function enrichCarFinancials(car, rates) {
    const deNet = car.deGross / 1.19;
    const deNetTryRaw = deNet * rates.eurRate;
    const withOtvRaw = deNetTryRaw * (1 + rates.otvRate / 100);
    const finalRaw = withOtvRaw * (1 + rates.kdvRate / 100);

    // Tahmini girdiden hesaplanan fiyat da tahminidir.
    const est = new Set(car.est || []);
    const has = (k) => est.has(k);
    if (has("deGross")) ["deNetEur", "deNetTry", "withOtvTry", "finalTry", "pricePerKm", "pricePerEvdbKm", "deEurPerKm"].forEach((k) => est.add(k));
    if (has("wltp")) est.add("pricePerKm");
    if (has("evdbRange")) ["pricePerEvdbKm", "deEurPerKm"].forEach((k) => est.add(k));

    return {
      ...car,
      est: [...est],
      deNetEur: Math.round(deNet),
      deNetTry: Math.round(deNetTryRaw),
      withOtvTry: Math.round(withOtvRaw),
      finalTry: Math.round(finalRaw),
      pricePerKm: Math.round(finalRaw / car.wltp),
      pricePerEvdbKm: Math.round(finalRaw / car.evdbRange),
      deEurPerKm: Math.round(car.deGross / car.evdbRange)
    };
  }

  // ---- Kullanıcı kolon şablonları ----
  function upsertPreset(list, name, cols) {
    const n = String(name || "").trim();
    if (!n) throw new Error("Şablon adı boş olamaz");
    const entry = { name: n, cols: [...cols] };
    const i = list.findIndex((p) => p.name === n);
    if (i === -1) return [...list, entry];
    const copy = [...list];
    copy[i] = entry;
    return copy;
  }

  function removePreset(list, name) {
    return list.filter((p) => p.name !== name);
  }

  function parsePresets(raw, validKeys) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return [];
    }
    if (!Array.isArray(data)) return [];
    return data
      .filter((p) => p && typeof p.name === "string" && Array.isArray(p.cols))
      .map((p) => ({ name: p.name, cols: p.cols.filter((k) => validKeys.has(k)) }));
  }

  // ---- Araştırma ek dosyalarının birleştirilmesi ----
  // extra: aynı id'li kaydın yerini alır, yeni id'ler sona eklenir.
  // availability: kayıtta availFrom yoksa satış dönemi ve kaynağı uygulanır.
  function mergeCatalog(base, extra, availability) {
    const byId = new Map(base.map((c) => [c.id, c]));
    const order = base.map((c) => c.id);
    for (const c of extra || []) {
      if (!byId.has(c.id)) order.push(c.id);
      byId.set(c.id, c);
    }
    return order.map((id) => {
      const car = byId.get(id);
      const a = availability && availability[id];
      if (!a || car.availFrom) return car;
      return { ...car, availFrom: a.availFrom, availTo: a.availTo ?? null, src: [...(car.src || []), ...(a.src || [])] };
    });
  }

  // Daha önce sunulmamış varsayılan araçları kullanıcının listesine bir kez ekler.
  // offeredIds: daha önce sunulmuş varsayılan id'ler. Çıkarılan araçlar bu kümede kaldığı için geri gelmez.
  function addNewDefaults(savedIds, catalog, offeredIds) {
    const offered = new Set(offeredIds);
    const have = new Set(savedIds);
    const added = [];
    for (const c of catalog) {
      if (!c.default || offered.has(c.id)) continue;
      offered.add(c.id);
      if (!have.has(c.id)) added.push(c.id);
    }
    return { ids: [...savedIds, ...added], offered: [...offered] };
  }

  // Ek veri dosyası kaydının eksiksiz olduğunu denetler; hata mesajları listesi döner.
  const REQUIRED_STRINGS = ["brand", "model", "variant", "arch", "chem", "warranty", "portLoc", "acPhase", "acTime", "v2l", "drive", "body", "seg", "dims"];
  const REQUIRED_BOOLS = ["precond", "navPrecond", "autocharge", "plugCharge", "v2h", "heatPump"];
  const YM = /^\d{4}-(0[1-9]|1[0-2])$/;
  function validateRecord(rec, numericKeys) {
    const errs = [];
    for (const k of numericKeys) if (!(typeof rec[k] === "number" && Number.isFinite(rec[k]))) errs.push(`${k}: sayı değil`);
    for (const k of ["deGross", "wltp", "evdbRange", "batNet", "dc10to80"]) if (!(rec[k] > 0)) errs.push(`${k}: 0'dan büyük olmalı`);
    for (const k of REQUIRED_STRINGS) if (typeof rec[k] !== "string" || !rec[k]) errs.push(`${k}: metin eksik`);
    for (const k of REQUIRED_BOOLS) if (typeof rec[k] !== "boolean") errs.push(`${k}: true/false olmalı`);
    if (!Array.isArray(rec.src) || rec.src.length === 0 || rec.src.some((s) => !/^https:\/\//.test(s.url || ""))) errs.push("src: https kaynak eksik");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rec.checked || "")) errs.push("checked: YYYY-MM-DD olmalı");
    if (!YM.test(rec.availFrom || "")) errs.push("availFrom: YYYY-MM olmalı");
    if (!(rec.availTo === null || YM.test(rec.availTo || ""))) errs.push("availTo: null ya da YYYY-MM olmalı");
    if (rec.est !== undefined && !Array.isArray(rec.est)) errs.push("est: dizi olmalı");
    return errs;
  }

  // ---- Kolon filtreleri ----
  // "40.000" → 40000, "5,6" → 5.6, "1.5" → 1.5 (nokta + tam 3 hane = binlik ayırıcı).
  function parseTrNumber(s) {
    let t = String(s).replace(/\s/g, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    if (!/^-?\d+(\.\d+)?$/.test(t)) return NaN;
    return Number(t);
  }

  const trLower = (s) => String(s).toLocaleLowerCase("tr-TR");

  // Bir hücre değerinin kolon filtresine uyup uymadığı.
  // Sayı: ">400", ">=400", "<40.000", "300-500", "435" (eşit). Metin: içerir. Evet/hayır: "var"/"yok".
  function matchColumnFilter(value, filterText, type) {
    const f = String(filterText || "").trim();
    if (!f) return true;
    if (type === "boolean") {
      const yes = /^(var|evet|e|1|true|✓)$/i.test(f);
      const no = /^(yok|hayır|hayir|h|0|false|✗)$/i.test(f);
      if (!yes && !no) return true;
      return Boolean(value) === yes;
    }
    if (type === "number") {
      const range = f.match(/^(.+?)\s*-\s*(.+)$/);
      const cmp = f.match(/^(>=|<=|>|<|=)\s*(.+)$/);
      const v = Number(value);
      let ok;
      if (cmp) {
        const n = parseTrNumber(cmp[2]);
        if (isNaN(n)) return true;
        if (value === undefined || value === null || isNaN(v)) return false;
        ok = { ">": v > n, ">=": v >= n, "<": v < n, "<=": v <= n, "=": v === n }[cmp[1]];
      } else if (range && !isNaN(parseTrNumber(range[1])) && !isNaN(parseTrNumber(range[2]))) {
        if (value === undefined || value === null || isNaN(v)) return false;
        ok = v >= parseTrNumber(range[1]) && v <= parseTrNumber(range[2]);
      } else {
        const n = parseTrNumber(f);
        if (isNaN(n)) return true;
        if (value === undefined || value === null || isNaN(v)) return false;
        ok = v === n;
      }
      return ok;
    }
    return trLower(value ?? "").includes(trLower(f));
  }

  // Kaydırma çubuğu için sınırlar: ~200 adımlık "yuvarlak" adım (1/2/5 × 10^k), kesirli değerlerde 0,1.
  function numericBounds(values) {
    const clean = values.filter((v) => typeof v === "number" && Number.isFinite(v));
    if (!clean.length) return null;
    let lo = Math.min(...clean);
    let hi = Math.max(...clean);
    const decimals = clean.some((v) => !Number.isInteger(v)) ? 1 : 0;
    let step;
    if (decimals) step = 0.1;
    else {
      const raw = (hi - lo) / 200;
      step = 1;
      if (raw > 1) {
        const mag = 10 ** Math.floor(Math.log10(raw));
        step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= raw);
      }
    }
    const r = (x) => Number(x.toFixed(decimals));
    lo = r(Math.floor(lo / step + 1e-9) * step);
    hi = r(Math.ceil(hi / step - 1e-9) * step);
    return { min: lo, max: hi, step, decimals };
  }

  function formatRangeFilter(lo, hi, decimals) {
    const f = (x) => Number(x).toFixed(decimals).replace(".", ",");
    return `${f(lo)}-${f(hi)}`;
  }

  // Filtre metninden [alt, üst] sınırı (bilinmeyen taraf null); çubuğa çevrilemiyorsa null.
  function parseRangeFilter(text) {
    const f = String(text || "").trim();
    if (!f) return null;
    const cmp = f.match(/^(>=|<=|>|<)\s*(.+)$/);
    if (cmp) {
      const n = parseTrNumber(cmp[2]);
      if (isNaN(n)) return null;
      return cmp[1][0] === ">" ? [n, null] : [null, n];
    }
    const range = f.match(/^(.+?)\s*-\s*(.+)$/);
    if (range) {
      const a = parseTrNumber(range[1]);
      const b = parseTrNumber(range[2]);
      return isNaN(a) || isNaN(b) ? null : [a, b];
    }
    return null;
  }

  // Çok basamaklı sayılar: ≥10.000 binlik "K" (34.429 → 34,4K), ≥1 milyon "M" (2.983.546 → 2,98M).
  function formatK(n) {
    const v = Number(n);
    const abs = Math.abs(v);
    if (abs < 10000) return new Intl.NumberFormat("tr-TR").format(Math.round(v));
    if (Math.round(abs / 1000) >= 1000) {
      const m = v / 1e6;
      const digits = Math.abs(m) < 10 ? 2 : 1;
      return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: digits }).format(m) + "M";
    }
    const k = v / 1000;
    const digits = Math.abs(Math.round(k * 10) / 10) < 100 ? 1 : 0;
    return new Intl.NumberFormat("tr-TR", { maximumFractionDigits: digits }).format(k) + "K";
  }

  const api = { formatK, numericBounds, formatRangeFilter, parseRangeFilter, matchColumnFilter, parseTrNumber, validateRecord, mergeCatalog, addNewDefaults, formatSalesPeriod, currentYearMonth, upsertPreset, removePreset, parsePresets, buildCatalog, enrichCarFinancials, isEstimated, estMark, exportRows };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EVLib = api;
})(typeof window !== "undefined" ? window : globalThis);
