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
  function buildCatalog(raw) {
    return raw.map((car) => {
      const est = new Set(car.est || []);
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

      out.est = [...est];
      return out;
    });
  }

  function isEstimated(car, key) {
    return Array.isArray(car.est) && car.est.includes(key);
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
    return {
      ...car,
      deNetEur: Math.round(deNet),
      deNetTry: Math.round(deNetTryRaw),
      withOtvTry: Math.round(withOtvRaw),
      finalTry: Math.round(finalRaw),
      pricePerKm: Math.round(finalRaw / car.wltp),
      pricePerEvdbKm: Math.round(finalRaw / car.evdbRange),
      deEurPerKm: Math.round(car.deGross / car.evdbRange)
    };
  }

  const api = { buildCatalog, enrichCarFinancials, isEstimated, exportRows };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EVLib = api;
})(typeof window !== "undefined" ? window : globalThis);
