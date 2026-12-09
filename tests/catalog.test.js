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

test("enrichCarFinancials matches Gemini table for MG4 (55.51 / 25 / 20)", () => {
  const mg4 = EVLib.buildCatalog(loadRawCatalog()).find((c) => c.id === 0);
  const r = EVLib.enrichCarFinancials(mg4, RATES);
  assert.equal(r.deNetEur, 33605);
  assert.equal(r.finalTry, 2798124);
});
