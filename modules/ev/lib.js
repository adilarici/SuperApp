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

      out.salesPeriod = formatSalesPeriod(car.availFrom, car.availTo);
      out.salesSortKey = car.availFrom || "9999-99";
      if (!car.availFrom) est.add("salesPeriod");
      if (car.availTo && car.availTo < today) out.onSale = false;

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

  const api = { formatSalesPeriod, currentYearMonth, upsertPreset, removePreset, parsePresets, buildCatalog, enrichCarFinancials, isEstimated, estMark, exportRows };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EVLib = api;
})(typeof window !== "undefined" ? window : globalThis);
