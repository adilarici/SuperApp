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

const EVLib = require(path.join(EV_DIR, "lib.js"));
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

test("addNewDefaults appends unseen defaults once", () => {
  const catalog = [{ id: 0, default: true }, { id: 5 }, { id: 200, default: true }, { id: 201, default: true }];
  const first = EVLib.addNewDefaults([0], catalog, 101);
  assert.deepEqual(first.ids, [0, 200, 201]);
  assert.equal(first.seen, 201);
  const userRemoved = first.ids.filter((id) => id !== 200);
  const second = EVLib.addNewDefaults(userRemoved, catalog, first.seen);
  assert.deepEqual(second.ids, [0, 201]);
});

test("extra ids stay within their ranges", () => {
  const load = (file, key) => {
    const sb = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(EV_DIR, "data", file), "utf8"), sb);
    return JSON.parse(JSON.stringify(sb.window[key] || []));
  };
  const premium = load("ev-research-premium.js", "EV_EXTRA");
  const cn = load("ev-research-cn.js", "EV_EXTRA");
  const premiumBrands = new Set(["Audi", "BMW", "Mercedes", "Volvo"]);
  const cnBrands = new Set(["BYD", "MG"]);
  for (const c of premium) assert.ok((c.id >= 200 && c.id <= 299) || (c.id <= 101 && premiumBrands.has(c.brand)), `premium id ${c.id}`);
  for (const c of cn) assert.ok((c.id >= 300 && c.id <= 399) || (c.id >= 1 && c.id <= 101 && cnBrands.has(c.brand)), `cn id ${c.id}`);
  const ids = [...premium, ...cn].map((c) => c.id);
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
