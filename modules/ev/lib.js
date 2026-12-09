// EV modülünün saf hesap fonksiyonları. Tarayıcıda window.EVLib, Node'da module.exports.
(function (root) {
  // Ham katalog kaydından tabloda kullanılan türetilmiş alanları üretir.
  function buildCatalog(raw) {
    return raw.map((car) => {
      const consumption = Math.round((car.batNet * 1000) / car.evdbRange);
      const coldCity = Math.round(car.evdbRange * 0.90);
      const coldHighway = Math.round(car.evdbRange * 0.68);
      const coldCombined = Math.round(car.evdbRange * 0.78);
      const mildCity = Math.round(car.evdbRange * 1.42);
      const mildHighway = Math.round(car.evdbRange * 0.94);
      const mildCombined = Math.round(car.evdbRange * 1.15);
      const coldCons = Math.round((car.batNet * 1000) / coldCombined);
      const mildCons = Math.round((car.batNet * 1000) / mildCombined);
      const dcSpeedKmH = Math.round((car.evdbRange * 0.70) / (car.dc10to80 / 60));
      const acHoursNum = parseFloat(car.acTime) || 8;
      const acSpeedKmH = Math.round(car.evdbRange / acHoursNum);

      return {
        ...car,
        fullTitle: `${car.brand} ${car.model}`,
        consumption,
        coldCity,
        coldHighway,
        coldCombined,
        mildCity,
        mildHighway,
        mildCombined,
        coldCons,
        mildCons,
        dcSpeedKmH,
        acSpeedKmH,
        co2: 0
      };
    });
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

  const api = { buildCatalog, enrichCarFinancials };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.EVLib = api;
})(typeof window !== "undefined" ? window : globalThis);
