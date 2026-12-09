// RSS akışlarındaki yeni araç haberlerini modules/ev/data/ev-news.js dosyasına yazar.
// Çalıştırma: node scripts/check-news.js   (GitHub Actions her gün çalıştırır)
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const News = require("./news-lib.js");

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "modules", "ev", "data");
const OUT = path.join(DATA, "ev-news.js");

function loadWindow(files) {
  const sb = { window: {} };
  for (const f of files) {
    const p = path.join(DATA, f);
    if (fs.existsSync(p)) vm.runInNewContext(fs.readFileSync(p, "utf8"), sb);
  }
  return sb.window;
}

async function main() {
  const w = loadWindow(["ev-catalog.js", "ev-research-premium.js", "ev-research-cn.js", "ev-research-vw.js", "ev-news.js"]);
  const catalog = [...(w.EV_CATALOG || []), ...(w.EV_EXTRA || [])].map((c) => ({ brand: c.brand, model: c.model }));
  const old = (w.EV_NEWS && w.EV_NEWS.items) || [];
  const today = new Date().toISOString().slice(0, 10);

  const fresh = [];
  let okFeeds = 0;
  for (const feed of News.FEEDS) {
    try {
      const res = await fetch(feed.url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; rss-reader)" } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const items = News.parseRss(await res.text());
      okFeeds++;
      for (const it of items) {
        const m = News.matchCatalog(it.title, catalog);
        if (!m || !News.isLaunchNews(it.title, catalog)) continue;
        fresh.push({ ...it, source: feed.source, brand: m.brand, inCatalog: m.inCatalog });
      }
      console.log(`${feed.source}: ${items.length} haber okundu`);
    } catch (e) {
      console.warn(`${feed.source}: okunamadı (${e.message})`);
    }
  }
  if (okFeeds === 0) {
    console.error("Hiçbir akış okunamadı; dosya değiştirilmedi.");
    process.exitCode = 1;
    return;
  }

  // Katalog değişmiş olabilir: eski kayıtların "katalogda var" bilgisi de yenilenir.
  const refreshed = old.map((i) => ({ ...i, inCatalog: (News.matchCatalog(i.title, catalog) || i).inCatalog }));
  const items = News.mergeNews(refreshed, fresh, today);
  if (JSON.stringify(items) === JSON.stringify(old)) {
    console.log("Yeni haber yok; dosya değişmedi.");
    return;
  }
  const body =
    "// Otomatik üretilir: scripts/check-news.js (elle düzenlemeyin).\n" +
    "// Kaynak: haber sitelerinin RSS akışları; yalnızca başlık, bağlantı ve tarih.\n" +
    `window.EV_NEWS = {\n  updated: ${JSON.stringify(today)},\n  items: [\n` +
    items.map((i) => "    " + JSON.stringify(i)).join(",\n") +
    "\n  ]\n};\n";
  fs.writeFileSync(OUT, body);
  console.log(`${items.length} haber yazıldı (${items.filter((i) => !i.inCatalog).length} katalogda yok).`);
}

main();
