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

function mg4Raw(overrides = {}) {
  return { ...loadRawCatalog().find((c) => c.id === 0), ...overrides };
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

test("enrichCarFinancials matches Gemini table for MG4 (55.51 / 25 / 20)", () => {
  const mg4 = EVLib.buildCatalog(loadRawCatalog()).find((c) => c.id === 0);
  const r = EVLib.enrichCarFinancials(mg4, RATES);
  assert.equal(r.deNetEur, 33605);
  assert.equal(r.finalTry, 2798124);
});
