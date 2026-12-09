// Yeni araç haberlerini RSS akışlarından süzen saf yardımcılar (Node, bağımlılıksız).
// ev-database.org otomatik toplamayı yasakladığı için kaynak olarak yalnızca
// otomatik okunmak üzere yayımlanan RSS akışları kullanılır; yalnızca başlık, bağlantı ve tarih saklanır.

const FEEDS = [
  { source: "electrive", url: "https://www.electrive.net/feed/" },
  { source: "ecomento", url: "https://ecomento.de/feed/" },
  { source: "InsideEVs DE", url: "https://insideevs.de/rss/articles/all/" }
];

// Katalogda henüz olmayan ama Almanya'da EV satan/satacak markalar.
const EXTRA_BRANDS = [
  "Alfa Romeo", "Alpine", "Avatr", "Chery", "Citroën", "Citroen", "Cupra", "Dacia", "Denza", "DS", "Fiat", "Firefly",
  "Genesis", "GWM", "Honda", "Hongqi", "Jaecoo", "Jaguar", "Jeep", "Lancia", "Leapmotor", "Lexus", "Lotus", "Lucid",
  "Lynk & Co", "Mazda", "Nio", "NIO", "Omoda", "ORA", "Rivian", "Subaru", "Suzuki", "VinFast", "Xiaomi", "Dongfeng", "Voyah", "Kia"
];

const BRAND_ALIASES = {
  Mercedes: ["Mercedes", "Mercedes-Benz"],
  Volkswagen: ["Volkswagen", "VW"],
  XPENG: ["Xpeng", "XPENG", "XPeng"],
  Mini: ["Mini", "MINI"],
  Smart: ["Smart", "smart #"]
};

const LAUNCH_RE = /(Marktstart|marktstart|bestellbar|Bestellstart|Bestellbücher|Vorverkauf|Preis|preis|kostet|\d[\d.]*\s?Euro|startet|starten|(in|nach) (Deutschland|Europa)|kommt|Premiere|premiere|vorgestellt|enthüllt|Debüt|debütiert|Auslieferung|Facelift|Neuauflage|Fahrbericht|konfigurierbar)/;
// Araç değil şirket/sanayi haberi olduğunu gösteren sözcükler.
const NOT_CAR_RE = /(Werk|werk\b|Fabrik|Vorstand|Software|Gewinn|Umsatz|Absatz|Quartal|Aktie|Streik|Stellen|Mitarbeiter|Zulassungszahlen)/;

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(s) {
  return String(s)
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block, name) {
  const m = block.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
}

// RSS metnini { title, link, date: "YYYY-MM-DD" } listesine çevirir.
function parseRss(xml) {
  const items = [];
  for (const m of String(xml).matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const title = tag(m[0], "title");
    const link = tag(m[0], "link");
    const d = new Date(tag(m[0], "pubDate"));
    if (!title || !/^https:\/\//.test(link)) continue;
    items.push({ title, link, date: isNaN(d) ? "" : d.toISOString().slice(0, 10) });
  }
  return items;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRe = (s, flags = "") => new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(s)}(?=$|[^\\p{L}\\p{N}])`, "u" + flags);

// Katalogdaki model adını haber başlığında aranacak çekirdek ada indirger.
function coreModel(model) {
  return model.replace(/\s*\(EQ\)$/, "").replace(/\s+(Electric|E-Tech)$/i, "").trim();
}

// catalog: [{ brand, model }]. Başlıktaki markayı ve modelin katalogda olup olmadığını bulur.
function matchCatalog(title, catalog) {
  const models = new Map();
  for (const c of catalog) {
    if (!models.has(c.brand)) models.set(c.brand, new Set());
    models.get(c.brand).add(coreModel(c.model));
  }
  for (const [brand, set] of models) {
    const aliases = BRAND_ALIASES[brand] || [brand];
    if (!aliases.some((a) => wordRe(a).test(title))) continue;
    const inCatalog = [...set].some((m) => wordRe(m, "i").test(title));
    return { brand, inCatalog };
  }
  for (const brand of EXTRA_BRANDS) {
    if (wordRe(brand).test(title)) return { brand, inCatalog: false };
  }
  return null;
}

// Bir araç markası geçen ve piyasaya çıkış/fiyat/tanıtım haberi olan başlıklar.
function isLaunchNews(title, catalog) {
  return Boolean(matchCatalog(title, catalog)) && LAUNCH_RE.test(title) && !NOT_CAR_RE.test(title);
}

// Eski listeyle birleştirir: bağlantıya göre tekilleştirir, firstSeen korunur,
// maxAgeDays'den eski haberler atılır, en yeni max kayıt tutulur.
function mergeNews(oldItems, fresh, today, { max = 200, maxAgeDays = 365 } = {}) {
  const byLink = new Map((oldItems || []).map((i) => [i.link, i]));
  for (const f of fresh) {
    const prev = byLink.get(f.link);
    byLink.set(f.link, { ...f, firstSeen: prev ? prev.firstSeen : today });
  }
  const cutoff = new Date(Date.parse(today) - maxAgeDays * 864e5).toISOString().slice(0, 10);
  return [...byLink.values()]
    .filter((i) => (i.date || i.firstSeen) >= cutoff)
    .sort((a, b) => (b.date || b.firstSeen).localeCompare(a.date || a.firstSeen) || a.title.localeCompare(b.title))
    .slice(0, max);
}

module.exports = { FEEDS, parseRss, matchCatalog, isLaunchNews, mergeNews, coreModel };
