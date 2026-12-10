const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const EV_DIR = path.join(__dirname, "..", "modules", "ev");

function loadRawCatalog() {
  const sandbox = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(EV_DIR, "data", "ev-catalog.js"), "utf8"), sandbox);
  // vm bağlamındaki diziyi bu bağlamın dizisine çevir (strict deepEqual prototip karşılaştırır)
  return JSON.parse(JSON.stringify(sandbox.window.EV_CATALOG));
}

function loadData(file, key) {
  const sb = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(EV_DIR, "data", file), "utf8"), sb);
  return sb.window[key] === undefined ? undefined : JSON.parse(JSON.stringify(sb.window[key]));
}

const EVLib = require(path.join(EV_DIR, "lib.js"));
// Ham kayıtta bulunması gereken sayısal alanlar (tablo kolonları için)
const NUMERIC_KEYS = ["deGross", "wltp", "evdbRange", "batNet", "batGross", "dcMax", "dcAvg", "dc10to80", "charge15Min", "oneStopRange", "roadtripScore", "acMax", "wltpCons", "powerKw", "powerHp", "torque", "accel", "topSpeed", "seats", "wheelbase", "trunk", "frunk", "trunkFold", "weight", "maxWeight", "towBraked", "towUnbraked", "roofLoad", "turnCircle"];
const RATES = { eurRate: 55.51, otvRate: 25, kdvRate: 20 };

test("catalog has 102 cars with unique ids 0..101", () => {
  const raw = loadRawCatalog();
  assert.equal(raw.length, 102);
  const ids = raw.map((c) => c.id).sort((a, b) => a - b);
  assert.deepEqual(ids, Array.from({ length: 102 }, (_, i) => i));
});

test("buildCatalog derives fullTitle = brand + model", () => {
  const cars = EVLib.buildCatalog(loadRawCatalog());
  const mg4 = cars.find((c) => c.id === 0);
  assert.equal(mg4.fullTitle, "MG MG4");
});

// Katalogdan bağımsız sabit test kaydı: kaynaklı ama hava kırılımları yok.
function mg4Raw(overrides = {}) {
  const base = { ...loadRawCatalog().find((c) => c.id === 0), src: [{ name: "test", url: "https://example.org" }], checked: "2026-12-09", est: [] };
  for (const k of ["coldCity", "coldHighway", "coldCombined", "mildCity", "mildHighway", "mildCombined", "availFrom", "availTo"]) delete base[k];
  return { ...base, ...overrides };
}

test("derived weather fields are marked estimated when absent", () => {
  const [car] = EVLib.buildCatalog([mg4Raw()]);
  assert.ok(car.est.includes("coldCity"));
  assert.ok(EVLib.isEstimated(car, "mildCombined"));
});

test("provided weather fields are used as-is and not estimated", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ coldCity: 300 })]);
  assert.equal(car.coldCity, 300);
  assert.equal(EVLib.isEstimated(car, "coldCity"), false);
});

test("raw est list is preserved", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ est: ["charge15Min"] })]);
  assert.equal(EVLib.isEstimated(car, "charge15Min"), true);
  assert.equal(EVLib.isEstimated(car, "wltp"), false);
});

test("cold/mild consumption follow their range field", () => {
  const [derived] = EVLib.buildCatalog([mg4Raw()]);
  assert.ok(EVLib.isEstimated(derived, "coldCons"));
  assert.equal(EVLib.isEstimated(derived, "consumption"), false);
  const [given] = EVLib.buildCatalog([mg4Raw({ coldCombined: 280, mildCombined: 420 })]);
  assert.equal(EVLib.isEstimated(given, "coldCons"), false);
  const [estRange] = EVLib.buildCatalog([mg4Raw({ est: ["evdbRange"] })]);
  assert.ok(EVLib.isEstimated(estRange, "consumption"));
});

test("range gained per minute = 70% of range / 10-80% time, one decimal", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ evdbRange: 330, wltp: 435, dc10to80: 26 })]);
  assert.equal(car.evdbKmPerMin, 8.9);
  assert.equal(car.wltpKmPerMin, 11.7);
  assert.equal(EVLib.isEstimated(car, "evdbKmPerMin"), false);
  const [estTime] = EVLib.buildCatalog([mg4Raw({ est: ["dc10to80"] })]);
  assert.ok(EVLib.isEstimated(estTime, "evdbKmPerMin"));
  assert.ok(EVLib.isEstimated(estTime, "wltpKmPerMin"));
  const [estWltp] = EVLib.buildCatalog([mg4Raw({ est: ["wltp"] })]);
  assert.ok(EVLib.isEstimated(estWltp, "wltpKmPerMin"));
  assert.equal(EVLib.isEstimated(estWltp, "evdbKmPerMin"), false);
});

test("range per minute from 15-min charge = charge15Min / 15, one decimal", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ charge15Min: 200 })]);
  assert.equal(car.charge15KmPerMin, 13.3);
  assert.equal(EVLib.isEstimated(car, "charge15KmPerMin"), false);
  const [est] = EVLib.buildCatalog([mg4Raw({ est: ["charge15Min"] })]);
  assert.ok(EVLib.isEstimated(est, "charge15KmPerMin"));
});

test("csv rows contain raw numbers, never the ≈ marker", () => {
  const cars = EVLib.buildCatalog([mg4Raw()]).map((c) => EVLib.enrichCarFinancials(c, RATES));
  const defs = [{ key: "fullTitle", label: "Marka" }, { key: "coldCity", label: "Şehir -10" }, { key: "heatPump", label: "Isı Pompası" }];
  const csv = EVLib.exportRows(cars, defs);
  assert.equal(csv[1], `"MG MG4";"${cars[0].coldCity}";"Var"`);
  assert.ok(!csv.join("\n").includes("≈"));
});

test("price fields inherit estimation from their inputs", () => {
  const [c1] = EVLib.buildCatalog([mg4Raw({ est: ["deGross"] })]);
  const p1 = EVLib.enrichCarFinancials(c1, RATES);
  for (const k of ["deNetEur", "deNetTry", "withOtvTry", "finalTry", "pricePerKm", "pricePerEvdbKm", "deEurPerKm"]) assert.ok(EVLib.isEstimated(p1, k), k);
  const [c2] = EVLib.buildCatalog([mg4Raw({ est: ["wltp"] })]);
  const p2 = EVLib.enrichCarFinancials(c2, RATES);
  assert.ok(EVLib.isEstimated(p2, "pricePerKm"));
  assert.equal(EVLib.isEstimated(p2, "finalTry"), false);
  const [c3] = EVLib.buildCatalog([mg4Raw({ est: ["evdbRange"] })]);
  assert.ok(EVLib.isEstimated(c3, "dcSpeedKmH"));
  assert.ok(EVLib.isEstimated(EVLib.enrichCarFinancials(c3, RATES), "pricePerEvdbKm"));
});

test("estMark returns ≈ only for estimated fields (catalog dropdown)", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ est: ["charge15Min"] })]);
  assert.equal(EVLib.estMark(car, "charge15Min"), "≈");
  assert.equal(EVLib.estMark(car, "deGross"), "");
});

test("upsertPreset adds then replaces by name", () => {
  let list = EVLib.upsertPreset([], "Uzun yol", ["wltp"]);
  list = EVLib.upsertPreset(list, "Aile", ["trunk"]);
  list = EVLib.upsertPreset(list, " Uzun yol ", ["evdbRange", "dcMax"]);
  assert.equal(list.length, 2);
  assert.deepEqual(list[0], { name: "Uzun yol", cols: ["evdbRange", "dcMax"] });
});

test("upsertPreset rejects blank name", () => {
  assert.throws(() => EVLib.upsertPreset([], "   ", ["wltp"]));
});

test("removePreset drops by name", () => {
  const list = [{ name: "A", cols: [] }, { name: "B", cols: [] }];
  assert.deepEqual(EVLib.removePreset(list, "A").map((p) => p.name), ["B"]);
});

test("parsePresets tolerates garbage and drops unknown column keys", () => {
  const keys = new Set(["wltp"]);
  assert.deepEqual(EVLib.parsePresets("{bozuk", keys), []);
  assert.deepEqual(EVLib.parsePresets(null, keys), []);
  assert.deepEqual(EVLib.parsePresets('{"a":1}', keys), []);
  assert.deepEqual(EVLib.parsePresets('[{"name":"A","cols":["wltp","yok"]},{"x":1}]', keys), [{ name: "A", cols: ["wltp"] }]);
});

test("formatSalesPeriod formats open, closed and unknown periods", () => {
  assert.equal(EVLib.formatSalesPeriod("2026-03", null), "03/2026'dan beri");
  assert.equal(EVLib.formatSalesPeriod("2022-02", "2025-02"), "02/2022 – 02/2025");
  assert.equal(EVLib.formatSalesPeriod(undefined), "Bilinmiyor");
});

test("past availTo derives onSale false", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ onSale: undefined, availFrom: "2022-09", availTo: "2025-02" })], "2026-12");
  assert.equal(car.onSale, false);
  assert.equal(car.salesPeriod, "09/2022 – 02/2025");
  assert.equal(car.salesSortKey, "2022-09");
});

test("availTo equal to current month is still on sale", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ onSale: undefined, availFrom: "2024-01", availTo: "2026-12" })], "2026-12");
  assert.notEqual(car.onSale, false);
});

test("missing availFrom marks salesPeriod estimated and sorts last", () => {
  const [car] = EVLib.buildCatalog([mg4Raw()], "2026-12");
  assert.ok(EVLib.isEstimated(car, "salesPeriod"));
  assert.equal(car.salesPeriod, "Bilinmiyor");
  assert.equal(car.salesSortKey, "9999-99");
});

test("mergeCatalog replaces same id and appends new", () => {
  const base = [{ id: 0, model: "A" }, { id: 1, model: "B" }];
  const merged = EVLib.mergeCatalog(base, [{ id: 1, model: "B2" }, { id: 200, model: "N" }], {});
  assert.deepEqual(merged.map((c) => `${c.id}:${c.model}`), ["0:A", "1:B2", "200:N"]);
});

test("mergeCatalog applies availability only when record lacks availFrom", () => {
  const base = [
    { id: 0, availFrom: "2022-09", src: [{ name: "x", url: "https://x" }] },
    { id: 1, src: [{ name: "y", url: "https://y" }] }
  ];
  const avail = {
    0: { availFrom: "2020-01", availTo: null, src: [{ name: "a", url: "https://a" }] },
    1: { availFrom: "2024-05", availTo: "2026-01", src: [{ name: "b", url: "https://b" }] }
  };
  const [c0, c1] = EVLib.mergeCatalog(base, [], avail);
  assert.equal(c0.availFrom, "2022-09");
  assert.equal(c1.availFrom, "2024-05");
  assert.equal(c1.availTo, "2026-01");
  assert.deepEqual(c1.src.map((s) => s.name), ["y", "b"]);
});

test("addNewDefaults appends not-yet-offered defaults once", () => {
  const catalog = [{ id: 0, default: true }, { id: 5 }, { id: 200, default: true }, { id: 201, default: true }];
  const first = EVLib.addNewDefaults([0], catalog, [0]);
  assert.deepEqual(first.ids, [0, 200, 201]);
  assert.deepEqual([...first.offered].sort((a, b) => a - b), [0, 200, 201]);
  const userRemoved = first.ids.filter((id) => id !== 200);
  const second = EVLib.addNewDefaults(userRemoved, catalog, first.offered);
  assert.deepEqual(second.ids, [0, 201]);
});

test("addNewDefaults offers existing ids promoted to default (not only higher ids)", () => {
  const catalog = [{ id: 0, default: true }, { id: 60, default: true }, { id: 305, default: true }];
  const r = EVLib.addNewDefaults([0], catalog, [0, 305]);
  assert.deepEqual(r.ids, [0, 60]);
});

test("addNewDefaults is independent of overlay arrival order", () => {
  const cnOnly = [{ id: 0, default: true }, { id: 300, default: true }];
  const r1 = EVLib.addNewDefaults([0], cnOnly, [0]);
  const both = [...cnOnly, { id: 200, default: true }];
  const r2 = EVLib.addNewDefaults(r1.ids, both, r1.offered);
  assert.deepEqual(r2.ids, [0, 300, 200]);
});

test("availFrom with open availTo derives onSale true even if record says false", () => {
  const [car] = EVLib.buildCatalog([mg4Raw({ onSale: false, availFrom: "2024-01", availTo: null })], "2026-12");
  assert.equal(car.onSale, true);
});

test("validateRecord flags missing numbers and bad dates", () => {
  const good = { ...mg4Raw(), availFrom: "2026-03", availTo: null };
  assert.deepEqual(EVLib.validateRecord(good, NUMERIC_KEYS), []);
  const bad = { ...good, dc10to80: undefined, availFrom: "2026-3", arch: undefined };
  const errs = EVLib.validateRecord(bad, NUMERIC_KEYS).join(" | ");
  assert.match(errs, /dc10to80/);
  assert.match(errs, /availFrom/);
  assert.match(errs, /arch/);
});

test("every overlay record is complete and yields no NaN", () => {
  for (const file of ["ev-research-premium.js", "ev-research-cn.js", "ev-research-vw.js"]) {
    for (const rec of loadData(file, "EV_EXTRA") || []) {
      assert.deepEqual(EVLib.validateRecord(rec, NUMERIC_KEYS), [], `${file} id ${rec.id}`);
      const [car] = EVLib.buildCatalog([rec]);
      const priced = EVLib.enrichCarFinancials(car, RATES);
      for (const [k, v] of Object.entries(priced)) if (typeof v === "number") assert.ok(Number.isFinite(v), `${file} id ${rec.id} ${k}`);
    }
  }
});

test("extra ids stay within their ranges and never replace another brand's car", () => {
  const base = new Map(loadRawCatalog().map((c) => [c.id, c]));
  const check = (recs, lo, hi, brands, label) => {
    for (const c of recs) {
      assert.ok(Number.isInteger(c.id) && c.id >= 0, `${label} id ${c.id}`);
      assert.ok(brands.has(c.brand), `${label} id ${c.id} brand ${c.brand}`);
      if (c.id <= 101) {
        assert.ok(base.has(c.id), `${label} id ${c.id} not in catalog`);
        assert.equal(base.get(c.id).brand, c.brand, `${label} id ${c.id} replaces another brand`);
        assert.notEqual(c.id, 0, `${label} must not rewrite MG4 Luxury (id 0)`);
      } else {
        assert.ok(c.id >= lo && c.id <= hi, `${label} id ${c.id} outside ${lo}-${hi}`);
      }
    }
  };
  const premium = loadData("ev-research-premium.js", "EV_EXTRA") || [];
  const cn = loadData("ev-research-cn.js", "EV_EXTRA") || [];
  check(premium, 200, 299, new Set(["Audi", "BMW", "Mercedes", "Volvo"]), "premium");
  check(cn, 300, 399, new Set(["BYD", "MG"]), "cn");
  const vw = loadData("ev-research-vw.js", "EV_EXTRA") || [];
  assert.ok(vw.length > 0, "vw overlay is empty");
  check(vw, 400, 499, new Set(["Volkswagen", "Cupra", "TOGG"]), "vw");
  const ids = [...premium, ...cn, ...vw].map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("phase-1 cars (id 0..28) have src[] non-empty and checked date", () => {
  for (const car of loadRawCatalog().filter((c) => c.id <= 28)) {
    assert.ok(Array.isArray(car.src) && car.src.length > 0, `id ${car.id} src`);
    assert.match(car.checked || "", /^\d{4}-\d{2}-\d{2}$/, `id ${car.id} checked`);
    for (const s of car.src) assert.match(s.url, /^https:\/\//, `id ${car.id} url`);
  }
});

test("unsourced record (no checked date) marks every spec field estimated", () => {
  const raw = { ...mg4Raw(), id: 500 };
  delete raw.checked;
  delete raw.src;
  delete raw.est;
  const [car] = EVLib.buildCatalog([raw]);
  for (const k of ["deGross", "wltp", "evdbRange", "trunk", "dims", "drive"]) assert.ok(EVLib.isEstimated(car, k), k);
  assert.equal(EVLib.isEstimated(car, "variant"), false);
});

test("sourced MG4 shows researched EVDB values as verified", () => {
  const mg4 = EVLib.buildCatalog(loadRawCatalog()).find((c) => c.id === 0);
  assert.equal(mg4.evdbRange, 360);
  assert.equal(mg4.coldCity, 355);
  assert.equal(EVLib.isEstimated(mg4, "evdbRange"), false);
  assert.equal(EVLib.isEstimated(mg4, "coldCity"), false);
  assert.equal(mg4.onSale, false);
});

test("enrichCarFinancials matches Gemini table for MG4 (55.51 / 25 / 20)", () => {
  const r = EVLib.enrichCarFinancials({ deGross: 39990, wltp: 435, evdbRange: 360 }, RATES);
  assert.equal(r.deNetEur, 33605);
  assert.equal(r.finalTry, 2798124);
});

test("matchColumnFilter: numeric comparisons, ranges and Turkish number formats", () => {
  const m = EVLib.matchColumnFilter;
  assert.equal(m(450, ">400", "number"), true);
  assert.equal(m(400, ">400", "number"), false);
  assert.equal(m(400, ">=400", "number"), true);
  assert.equal(m(39990, "<40.000", "number"), true);
  assert.equal(m(5.6, "<=5,6", "number"), true);
  assert.equal(m(350, "300-500", "number"), true);
  assert.equal(m(550, "300 - 500", "number"), false);
  assert.equal(m(435, "435", "number"), true);
  assert.equal(m(435, "43", "number"), false);
  assert.equal(m(undefined, ">1", "number"), false);
  assert.equal(m(435, "", "number"), true);
  assert.equal(m(435, "abc", "number"), true, "unparseable filter is ignored");
});

test("matchColumnFilter: text contains (Turkish case) and yes/no for booleans", () => {
  const m = EVLib.matchColumnFilter;
  assert.equal(m("İç Mekân AWD", "awd", "string"), true);
  assert.equal(m("İç Mekân", "iç", "string"), true);
  assert.equal(m("RWD", "awd", "string"), false);
  assert.equal(m(true, "var", "boolean"), true);
  assert.equal(m(false, "var", "boolean"), false);
  assert.equal(m(false, "yok", "boolean"), true);
  assert.equal(m(true, "evet", "boolean"), true);
});

test("numericBounds: nice step and rounded ends, decimals for fractional values", () => {
  assert.equal(EVLib.numericBounds([]), null);
  assert.equal(EVLib.numericBounds([null, "x"]), null);
  assert.deepEqual(EVLib.numericBounds([312, 455, 620]), { min: 312, max: 620, step: 2, decimals: 0 });
  assert.deepEqual(EVLib.numericBounds([9.7, 12.34, 15]), { min: 9.7, max: 15, step: 0.1, decimals: 1 });
  const big = EVLib.numericBounds([1771189, 4476019]);
  assert.equal(big.step, 20000);
  assert.equal(big.min, 1760000);
  assert.equal(big.max, 4480000);
  assert.deepEqual(EVLib.numericBounds([5, 5]), { min: 5, max: 5, step: 1, decimals: 0 });
});

test("range filter text round-trips through matchColumnFilter", () => {
  assert.equal(EVLib.formatRangeFilter(310, 450, 0), "310-450");
  assert.equal(EVLib.formatRangeFilter(9.7, 12.3, 1), "9,7-12,3");
  assert.equal(EVLib.formatRangeFilter(1760000, 3000000, 0), "1760000-3000000");
  assert.ok(EVLib.matchColumnFilter(10, EVLib.formatRangeFilter(9.7, 12.3, 1), "number"));
  assert.ok(!EVLib.matchColumnFilter(12.4, EVLib.formatRangeFilter(9.7, 12.3, 1), "number"));
  assert.ok(EVLib.matchColumnFilter(2500000, "1760000-3000000", "number"));
  assert.deepEqual(EVLib.parseRangeFilter("9,7-12,3"), [9.7, 12.3]);
  assert.deepEqual(EVLib.parseRangeFilter(">=550"), [550, null]);
  assert.deepEqual(EVLib.parseRangeFilter("<40.000"), [null, 40000]);
  assert.equal(EVLib.parseRangeFilter("abc"), null);
  assert.equal(EVLib.parseRangeFilter(""), null);
});

test("formatK: large numbers shown in thousands with K", () => {
  assert.equal(EVLib.formatK(5432), "5.432");
  assert.equal(EVLib.formatK(9999), "9.999");
  assert.equal(EVLib.formatK(34429), "34,4K");
  assert.equal(EVLib.formatK(50000), "50K");
  assert.equal(EVLib.formatK(99960), "100K");
  assert.equal(EVLib.formatK(999400), "999K");
  assert.equal(EVLib.formatK(999600), "1M");
  assert.equal(EVLib.formatK(1989031), "1,99M");
  assert.equal(EVLib.formatK(2983546), "2,98M");
  assert.equal(EVLib.formatK(12345678), "12,3M");
  assert.equal(EVLib.formatK(-2983546), "-2,98M");
  assert.equal(EVLib.formatK(-34429), "-34,4K");
});
