const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const News = require(path.join(__dirname, "..", "scripts", "news-lib.js"));

const CATALOG = [
  { brand: "Kia", model: "EV3" },
  { brand: "Mercedes", model: "GLC (EQ)" },
  { brand: "Ford", model: "Explorer Electric" },
  { brand: "Volkswagen", model: "ID.3" },
  { brand: "MG", model: "MG4" }
];

test("parseRss reads title, https link and date, decoding CDATA and entities", () => {
  const xml = `<rss><channel><title>x</title>
    <item><title><![CDATA[Kia EV2 startet bei 26.990 Euro &#8211; jetzt bestellbar]]></title><link>https://example.org/a</link><pubDate>Tue, 08 Dec 2026 09:00:00 +0000</pubDate></item>
    <item><title>Ohne Link</title><link>http://insecure.example/b</link></item>
  </channel></rss>`;
  assert.deepEqual(News.parseRss(xml), [
    { title: "Kia EV2 startet bei 26.990 Euro – jetzt bestellbar", link: "https://example.org/a", date: "2026-12-08" }
  ]);
});

test("matchCatalog finds brand and whether the model is already in the catalog", () => {
  assert.deepEqual(News.matchCatalog("Kia EV2 startet in Deutschland", CATALOG), { brand: "Kia", inCatalog: false });
  assert.deepEqual(News.matchCatalog("Facelift für den Kia EV3", CATALOG), { brand: "Kia", inCatalog: true });
  assert.deepEqual(News.matchCatalog("Mercedes-Benz GLC mit EQ-Technologie: Preise", CATALOG), { brand: "Mercedes", inCatalog: true });
  assert.deepEqual(News.matchCatalog("VW ID.3 Neo kommt", CATALOG), { brand: "Volkswagen", inCatalog: true });
  assert.deepEqual(News.matchCatalog("Ford Explorer: neue Variante", CATALOG), { brand: "Ford", inCatalog: true });
  assert.deepEqual(News.matchCatalog("Leapmotor B10 kostet 29.900 Euro", CATALOG), { brand: "Leapmotor", inCatalog: false });
  assert.equal(News.matchCatalog("EU ernennt 19 strategische Rohstoffprojekte", CATALOG), null);
});

test("isLaunchNews needs a car brand and a launch/price keyword", () => {
  assert.equal(News.isLaunchNews("Kia EV2: Marktstart im Frühjahr", CATALOG), true);
  assert.equal(News.isLaunchNews("Kia baut Werk in der Slowakei aus", CATALOG), false);
  assert.equal(News.isLaunchNews("Norwegen fördert Schwerverkehr mit Milliarden", CATALOG), false);
  assert.equal(News.isLaunchNews("VW-Vorstand uneins über China-Software für Europa", CATALOG), false);
  assert.equal(News.isLaunchNews("BYD plant wohl neues Batteriewerk in Brasilien", CATALOG), false);
  assert.equal(News.isLaunchNews("Avatr 06T: Elektroautos starten 2027 in Europa", CATALOG), true);
  assert.equal(News.isLaunchNews("Elektrischer Mercedes-AMG C 53 für rund 82.000 Euro", CATALOG), true);
});

test("mergeNews keeps firstSeen, dedupes by link, drops old items and caps size", () => {
  const old = [{ title: "A", link: "https://x/a", date: "2026-12-01", firstSeen: "2026-12-01", brand: "Kia", inCatalog: false }];
  const fresh = [
    { title: "A", link: "https://x/a", date: "2026-12-01", brand: "Kia", inCatalog: true },
    { title: "B", link: "https://x/b", date: "2026-12-08", brand: "MG", inCatalog: false },
    { title: "Old", link: "https://x/old", date: "2024-01-01", brand: "MG", inCatalog: false }
  ];
  const merged = News.mergeNews(old, fresh, "2026-12-09");
  assert.deepEqual(merged.map((i) => i.link), ["https://x/b", "https://x/a"]);
  assert.equal(merged[1].firstSeen, "2026-12-01");
  assert.equal(merged[1].inCatalog, true);
  assert.equal(merged[0].firstSeen, "2026-12-09");
  assert.equal(News.mergeNews([], fresh, "2026-12-09", { max: 1 }).length, 1);
});
