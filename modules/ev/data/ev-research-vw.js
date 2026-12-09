// Araştırma 4c: Volkswagen, Cupra, TOGG (Almanya, kontrol 2026-12-09).
// Yeni varyantlar: id 400–499. Katalogdaki mevcut araçlar (47–54, 58–59) aynı id ile tam kayıt olarak buraya yazılır.
// Her kayıtta: src, checked, availFrom, availTo (null = hâlâ satışta), est; satıştakiler default: true.
//
// Yazım şekli ev-research-premium.js ile aynıdır: her kayıt bir model tabanından (B.*) türetilir ve
// yalnızca kaynakta bulunan alanları ezer. `ok` listesindeki alanlar kaynakla doğrulandı; geri kalan
// bütün teknik alanlar `est` listesine girer (tabloda ≈). Kaynakta olmayan değerler en yakın varyanttan kopyalanır.
// ev-database.org taranmadı; yalnızca web aramasıyla bulunan üretici, ADAC, electrive, ecomento ve basın kaynakları kullanıldı.
// availFrom: Almanya'da sipariş/satış başlangıcı. Ay belirsizse est'e "salesPeriod" eklenir.
(function () {
  const SPEC = [
    "deGross", "wltp", "evdbRange", "batNet", "batGross", "dcMax", "dcAvg", "dc10to80", "charge15Min", "oneStopRange", "roadtripScore",
    "acMax", "wltpCons", "powerKw", "powerHp", "torque", "accel", "topSpeed", "seats", "wheelbase", "trunk", "frunk", "trunkFold",
    "weight", "maxWeight", "towBraked", "towUnbraked", "roofLoad", "turnCircle",
    "arch", "chem", "warranty", "portLoc", "acPhase", "acTime", "v2l", "drive", "body", "seg", "dims",
    "precond", "navPrecond", "autocharge", "plugCharge", "v2h", "heatPump"
  ];

  // Kaynaklar
  const S = {
    elId3Neo: { name: "electrive: ID.3 Neo ab 33.995 €", url: "https://www.electrive.com/2026/04/17/germany-vw-id-3-neo-starts-at-33995-euros/" },
    ievId3Neo: { name: "InsideEVs: ID.3 Neo Daten und Preise", url: "https://insideevs.de/news/793140/vw-id3-neo-daten-preise/" },
    vwId3Neo: { name: "volkswagen.de: Der neue ID.3 Neo", url: "https://www.volkswagen.de/de/modelle/der-neue-id3-neo.html" },
    abId3Neo: { name: "AUTO BILD: ID.3 Neo", url: "https://www.autobild.de/marken-modelle/vw/id-3-neo/" },
    vwPolo: { name: "volkswagen.de: ID. Polo", url: "https://www.volkswagen.de/de/modelle/id-polo.html" },
    webPolo: { name: "web.de: ID. Polo 334 km, 24.995 €", url: "https://web.de/magazine/auto/334-km-reichweite-24995-euro-erschwinglichste-vw-id-polo-42525488" },
    bsPolo: { name: "basicthinking: ID. Polo ab 24.995 €", url: "https://www.basicthinking.de/blog/2026/05/04/vw-id-polo-startet-ab-24-995-euro/" },
    elPoloGti: { name: "electrive: ID. Polo GTI knapp unter 40.000 €", url: "https://www.electrive.net/2026/10/07/vw-ruft-fuer-id-polo-gti-knapp-unter-40-000-euro-auf/" },
    ecoCross: { name: "ecomento: ID. Cross mit 37 kWh ab 27.995 €", url: "https://ecomento.de/2026/10/19/vw-id-cross-mit-37-kwh-batterie-ab-27995-euro-bestellbar/" },
    elCross: { name: "electrive: ID. Cross startet ab 34.025 €", url: "https://www.electrive.net/2026/07/23/vw-id-cross-startet-zunaechst-ab-34-025-euro/" },
    amsCross: { name: "auto motor und sport: ID. Cross bis 436 km", url: "https://www.auto-motor-und-sport.de/neuheiten/bis-zu-436-km-reichweite-vw-id-cross-2026/" },
    elTiguan: { name: "electrive: ID. Tiguan ab 42.695 €", url: "https://www.electrive.net/2026/10/09/vw-id-tiguan-feiert-premiere/" },
    amsTiguan: { name: "auto motor und sport: ID. Tiguan Preise", url: "https://www.auto-motor-und-sport.de/elektroauto/vw-id-tiguan-zu-diesen-preisen-startet-der-e-suv/" },
    adacTiguan: { name: "ADAC: ID. Tiguan Fahrbericht", url: "https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/vw/vw-id-tiguan/" },
    elIdPraemie: { name: "electrive: VW ID.-Kaufprämie (Listenpreise ID.4)", url: "https://www.electrive.net/2026/01/07/vw-bietet-bis-zu-5-000-euro-id-kaufpraemie/" },
    vwNewsId4: { name: "VW Newsroom: ID.4/ID.5 Upgrade", url: "https://www.volkswagen-newsroom.com/en/press-releases/upgrade-for-the-id4-and-id5-new-infotainment-system-with-intuitive-operation-new-electric-drive-with-more-power-and-efficiency-17728" },
    pcwId5: { name: "PC-WELT: VW stellt ID.5 ein", url: "https://www.pcwelt.de/article/3247498/vw-stellt-dieses-auto-nach-nur-vier-jahren-bauzeit-ein-id-5.html" },
    vwId5: { name: "volkswagen.de: ID.5", url: "https://www.volkswagen.de/de/modelle/id5.html" },
    vwId7: { name: "VW Newsroom: ID.7 bestellbar", url: "https://www.volkswagen-newsroom.com/de/pressemitteilungen/der-neue-vollelektrische-id7-ist-ab-sofort-bestellbar-17554" },
    vwId7t: { name: "volkswagen.de: ID.7 Tourer Varianten", url: "https://www.volkswagen.de/de/modelle.html/__app/der-id-7-tourer.app" },
    vwId7gtx: { name: "volkswagen.de: ID.7 GTX Tourer", url: "https://www.volkswagen.de/de/modelle/id-7-gtx-tourer.html" },
    elBuzz: { name: "electrive: VWN wertet den ID. Buzz auf", url: "https://www.electrive.net/2026/04/22/vwn-wertet-den-id-buzz-auf/" },
    amsBuzz: { name: "auto motor und sport: ID.Buzz Modellpflege 2026", url: "https://www.auto-motor-und-sport.de/elektroauto/vw-id-buzz-modellpflege-2026-neue-allrad-variante-und-bessere-bedienung/" },
    acBuzz: { name: "autocolumn: ID. Buzz Pro 4MOTION bestellen", url: "https://www.autocolumn.com/e-auto-nachrichten/vw-id-buzz-pro-4motion-bestellen-welche-variante-2026/" },

    ievBorn: { name: "InsideEVs: Cupra Born Facelift 2026", url: "https://insideevs.de/news/789047/cupra-born-2026-facelift-daten/" },
    adacBorn: { name: "ADAC Autokatalog Born VZ (ab 06/26)", url: "https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/cupra/born/1generation-facelift/350016/" },
    abBorn: { name: "AUTO BILD: Cupra Born", url: "https://www.autobild.de/marken-modelle/cupra/born/" },
    amsBorn: { name: "auto motor und sport: Born Facelift", url: "https://www.auto-motor-und-sport.de/elektroauto/cupra-born-facelift-schaerferer-look-und-mehr-reichweite/" },
    ecoTav: { name: "ecomento: Tavascan 2026 Upgrades, neues Einstiegsmodell", url: "https://ecomento.de/2026/03/27/cupra-tavascan-2026-upgrades-und-neues-einstiegs-modell/" },
    cupraTav: { name: "cupraofficial.de: Tavascan", url: "https://www.cupraofficial.de/lp/tavascan/electrification" },
    autoTav: { name: "automobile.at: Tavascan 2026 mit 140-kW-Basis", url: "https://www.automobile.at/magazine/791302" },
    ievRaval: { name: "InsideEVs: Cupra Raval Daten und Preise", url: "https://insideevs.de/features/786628/cupra-raval-vorstellung-daten-preise/" },
    cupraRaval: { name: "cupraofficial.de: Raval", url: "https://www.cupraofficial.de/fahrzeuge/raval" },
    abRaval: { name: "AUTO BILD: Cupra Raval", url: "https://www.autobild.de/marken-modelle/cupra/raval/" },

    elTogg: { name: "electrive: Togg-Preise zum Deutschland-Start", url: "https://www.electrive.net/2025/09/29/zum-deutschland-start-togg-gibt-die-preise-des-t10x-und-t10f-bekannt/" },
    ievTogg: { name: "InsideEVs: Togg T10X/T10F ab 41.200 €", url: "https://insideevs.de/news/770433/togg-t10x-elektrosuv-t%C3%BCrkei-marktstart/" },
    amsTogg: { name: "auto motor und sport: Deutschlandstart Togg", url: "https://www.auto-motor-und-sport.de/elektroauto/viel-ausstattung-starke-preise-grosse-reichweite-deutschlandstart-togg-t10x-und-t10f/" },
    webTogg: { name: "web.de: Togg T10X/T10F Preise", url: "https://web.de/magazine/auto/deutschlandstart-togg-t10x-t10f-ausstattung-starke-preise-grosse-reichweite-41429938" },
    adacT10xV1: { name: "ADAC Autokatalog Togg T10X V1 (ab 01/26)", url: "https://www.adac.de/rund-ums-fahrzeug/autokatalog/marken-modelle/togg/t10x/1generation/343933/" }
  };

  // Model tabanları (tam kayıt şekli). Değerler katalogdaki en yakın varyanttan; doğrulama `ok` ile yapılır.
  const base = (o) => o;
  const VW = { brand: "Volkswagen", arch: "400V", chem: "NMC", precond: true, navPrecond: true, warranty: "8 yıl / 160.000 km", autocharge: false, plugCharge: true, portLoc: "Sağ Arka", acPhase: "3-Faz", v2h: true, heatPump: true };
  const B = {
    // Katalog 47 (ID.3 Pro S) ile aynı
    id3: base({ ...VW, model: "ID.3", deGross: 43995, wltp: 559, evdbRange: 460, batNet: 77.0, batGross: 82.0, dcMax: 175, dcAvg: 128, dc10to80: 28, charge15Min: 185, oneStopRange: 510, roadtripScore: 4.0, acMax: 11, acTime: "8.25 sa", v2l: "Yok", wltpCons: 156, drive: "RWD", powerKw: 150, powerHp: 204, torque: 310, accel: 7.1, topSpeed: 160, body: "Hatchback", seg: "C", seats: 5, dims: "4264×1809×1564", wheelbase: 2770, trunk: 385, frunk: 0, trunkFold: 1267, weight: 1934, maxWeight: 2300, towBraked: 0, towUnbraked: 0, roofLoad: 0, turnCircle: 10.3 }),
    // ID.3 Neo: ID.3 tabanı, 2026 facelift (V2L ve çeki demiri çoğu varyantta mevcut olarak anons edildi, doğrulanmadı)
    neo: base({ ...VW, model: "ID.3 Neo", deGross: 44995, wltp: 630, evdbRange: 510, batNet: 79.0, batGross: 84.0, dcMax: 183, dcAvg: 135, dc10to80: 29, charge15Min: 205, oneStopRange: 565, roadtripScore: 4.5, acMax: 11, acTime: "8.5 sa", v2l: "Var", wltpCons: 143, drive: "RWD", powerKw: 170, powerHp: 231, torque: 545, accel: 6.8, topSpeed: 160, body: "Hatchback", seg: "C", seats: 5, dims: "4264×1809×1564", wheelbase: 2770, trunk: 385, frunk: 0, trunkFold: 1267, weight: 1950, maxWeight: 2330, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.3 }),
    // MEB Entry (ID. Polo / ID. Cross / Raval): ön çekiş, 37 kWh LFP veya 52 kWh NMC
    polo: base({ ...VW, model: "ID. Polo", deGross: 33795, wltp: 454, evdbRange: 365, batNet: 52.0, batGross: 56.0, dcMax: 105, dcAvg: 80, dc10to80: 24, charge15Min: 125, oneStopRange: 370, roadtripScore: 3.0, acMax: 11, acTime: "5.5 sa", v2l: "Var", wltpCons: 133, drive: "FWD", powerKw: 155, powerHp: 211, torque: 290, accel: 7.0, topSpeed: 160, body: "Hatchback", seg: "B", seats: 5, dims: "4053×1816×1530", wheelbase: 2600, trunk: 435, frunk: 0, trunkFold: 1243, weight: 1600, maxWeight: 2050, towBraked: 0, towUnbraked: 0, roofLoad: 75, turnCircle: 10.5, portLoc: "Sağ Ön" }),
    cross: base({ ...VW, model: "ID. Cross", deGross: 36525, wltp: 427, evdbRange: 345, batNet: 52.0, batGross: 56.0, dcMax: 105, dcAvg: 80, dc10to80: 24, charge15Min: 115, oneStopRange: 345, roadtripScore: 3.0, acMax: 11, acTime: "5.5 sa", v2l: "Var", wltpCons: 141, drive: "FWD", powerKw: 155, powerHp: 211, torque: 290, accel: 7.7, topSpeed: 175, body: "SUV", seg: "B", seats: 5, dims: "4161×1839×1588", wheelbase: 2601, trunk: 450, frunk: 25, trunkFold: 1359, weight: 1700, maxWeight: 2150, towBraked: 1200, towUnbraked: 750, roofLoad: 75, turnCircle: 10.6, portLoc: "Sağ Ön" }),
    // Katalog 49 (ID.4 Pro) ile aynı
    id4: base({ ...VW, model: "ID.4", deGross: 48635, wltp: 550, evdbRange: 445, batNet: 77.0, batGross: 82.0, dcMax: 135, dcAvg: 112, dc10to80: 28, charge15Min: 165, oneStopRange: 480, roadtripScore: 4.0, acMax: 11, acTime: "8.25 sa", v2l: "Yok", wltpCons: 161, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.7, topSpeed: 180, body: "SUV", seg: "D", seats: 5, dims: "4584×1852×1634", wheelbase: 2771, trunk: 543, frunk: 0, trunkFold: 1575, weight: 2156, maxWeight: 2660, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.3 }),
    // Katalog 50 (ID.5 Pro) ile aynı
    id5: base({ ...VW, model: "ID.5", deGross: 51195, wltp: 556, evdbRange: 455, batNet: 77.0, batGross: 82.0, dcMax: 135, dcAvg: 112, dc10to80: 28, charge15Min: 170, oneStopRange: 490, roadtripScore: 4.0, acMax: 11, acTime: "8.25 sa", v2l: "Yok", wltpCons: 158, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.7, topSpeed: 180, body: "SUV", seg: "D", seats: 5, dims: "4599×1852×1613", wheelbase: 2771, trunk: 549, frunk: 0, trunkFold: 1561, weight: 2163, maxWeight: 2660, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.3 }),
    // ID. Tiguan: ID.4 tabanı (MEB+, aynı aktarma organları)
    tig: base({ ...VW, model: "ID. Tiguan", deGross: 51350, wltp: 600, evdbRange: 485, batNet: 77.0, batGross: 82.0, dcMax: 185, dcAvg: 130, dc10to80: 26, charge15Min: 190, oneStopRange: 530, roadtripScore: 4.5, acMax: 11, acTime: "8.25 sa", v2l: "Var", wltpCons: 148, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.7, topSpeed: 180, body: "SUV", seg: "D", seats: 5, dims: "4580×1860×1640", wheelbase: 2770, trunk: 540, frunk: 0, trunkFold: 1570, weight: 2150, maxWeight: 2660, towBraked: 2000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.3 }),
    // Katalog 51/52 (ID.7 Pro / Pro S)
    id7: base({ ...VW, model: "ID.7", deGross: 53995, wltp: 618, evdbRange: 510, batNet: 77.0, batGross: 82.0, dcMax: 175, dcAvg: 132, dc10to80: 28, charge15Min: 195, oneStopRange: 565, roadtripScore: 4.5, acMax: 11, acTime: "8.25 sa", v2l: "Yok", wltpCons: 141, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.5, topSpeed: 180, body: "Liftback", seg: "E", seats: 5, dims: "4961×1862×1536", wheelbase: 2971, trunk: 532, frunk: 0, trunkFold: 1586, weight: 2172, maxWeight: 2630, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.9 }),
    id7s: base({ ...VW, model: "ID.7", deGross: 58985, wltp: 709, evdbRange: 565, batNet: 86.0, batGross: 91.0, dcMax: 200, dcAvg: 148, dc10to80: 26, charge15Min: 225, oneStopRange: 640, roadtripScore: 5.0, acMax: 11, acTime: "9.25 sa", v2l: "Yok", wltpCons: 136, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.6, topSpeed: 180, body: "Liftback", seg: "E", seats: 5, dims: "4961×1862×1536", wheelbase: 2971, trunk: 532, frunk: 0, trunkFold: 1586, weight: 2230, maxWeight: 2680, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.9 }),
    // Katalog 53 (ID.7 Tourer Pro S)
    id7t: base({ ...VW, model: "ID.7 Tourer", deGross: 59785, wltp: 690, evdbRange: 545, batNet: 86.0, batGross: 91.0, dcMax: 200, dcAvg: 148, dc10to80: 26, charge15Min: 215, oneStopRange: 620, roadtripScore: 5.0, acMax: 11, acTime: "9.25 sa", v2l: "Yok", wltpCons: 140, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.7, topSpeed: 180, body: "Station Wagon", seg: "E", seats: 5, dims: "4961×1862×1536", wheelbase: 2971, trunk: 605, frunk: 0, trunkFold: 1714, weight: 2245, maxWeight: 2710, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.9 }),
    // Katalog 54 (ID.Buzz LWB Pro)
    buzz: base({ ...VW, model: "ID.Buzz", deGross: 64580, wltp: 472, evdbRange: 385, batNet: 86.0, batGross: 91.0, dcMax: 200, dcAvg: 148, dc10to80: 26, charge15Min: 165, oneStopRange: 445, roadtripScore: 3.5, acMax: 11, acTime: "9.25 sa", v2l: "Yok", wltpCons: 206, drive: "RWD", powerKw: 210, powerHp: 286, torque: 560, accel: 7.9, topSpeed: 160, body: "MPV", seg: "E", seats: 7, dims: "4962×1985×1927", wheelbase: 3239, trunk: 1340, frunk: 0, trunkFold: 2469, weight: 2678, maxWeight: 3240, towBraked: 1000, towUnbraked: 750, roofLoad: 100, turnCircle: 11.8 }),

    // Katalog 58 (Born VZ)
    born: base({ ...VW, brand: "Cupra", model: "Born", deGross: 52770, wltp: 599, evdbRange: 480, batNet: 79.0, batGross: 84.0, dcMax: 185, dcAvg: 135, dc10to80: 26, charge15Min: 200, oneStopRange: 540, roadtripScore: 4.5, acMax: 11, acTime: "8.5 sa", v2l: "Yok", wltpCons: 146, drive: "RWD", powerKw: 240, powerHp: 326, torque: 545, accel: 5.6, topSpeed: 200, body: "Hatchback", seg: "C", seats: 5, dims: "4322×1809×1540", wheelbase: 2766, trunk: 385, frunk: 0, trunkFold: 1267, weight: 1999, maxWeight: 2360, towBraked: 0, towUnbraked: 0, roofLoad: 0, turnCircle: 10.2 }),
    // Katalog 59 (Tavascan Endurance)
    tav: base({ ...VW, brand: "Cupra", model: "Tavascan", deGross: 56210, wltp: 568, evdbRange: 460, batNet: 77.0, batGross: 82.0, dcMax: 135, dcAvg: 112, dc10to80: 28, charge15Min: 170, oneStopRange: 495, roadtripScore: 4.0, acMax: 11, acTime: "8.25 sa", v2l: "Yok", wltpCons: 156, drive: "RWD", powerKw: 210, powerHp: 286, torque: 545, accel: 6.8, topSpeed: 180, body: "SUV", seg: "D", seats: 5, dims: "4644×1861×1597", wheelbase: 2766, trunk: 540, frunk: 0, trunkFold: 1550, weight: 2178, maxWeight: 2665, towBraked: 1000, towUnbraked: 750, roofLoad: 75, turnCircle: 10.2 }),
    // Raval: ID. Polo tabanı
    raval: base({ ...VW, brand: "Cupra", model: "Raval", deGross: 34790, wltp: 445, evdbRange: 355, batNet: 52.0, batGross: 56.0, dcMax: 105, dcAvg: 80, dc10to80: 24, charge15Min: 120, oneStopRange: 360, roadtripScore: 3.0, acMax: 11, acTime: "5.5 sa", v2l: "Var", wltpCons: 135, drive: "FWD", powerKw: 155, powerHp: 211, torque: 290, accel: 7.0, topSpeed: 160, body: "Hatchback", seg: "B", seats: 5, dims: "4046×1784×1518", wheelbase: 2600, trunk: 441, frunk: 0, trunkFold: 1243, weight: 1600, maxWeight: 2050, towBraked: 0, towUnbraked: 0, roofLoad: 75, turnCircle: 10.5, portLoc: "Sağ Ön" }),

    // TOGG T10X: üretici/basın değerleri; ayrıntılar doğrulanmadı
    t10x: base({ brand: "TOGG", model: "T10X", deGross: 46190, wltp: 523, evdbRange: 415, batNet: 88.5, batGross: 92.0, arch: "400V", chem: "NMC", precond: true, navPrecond: true, warranty: "8 yıl / 160.000 km", dcMax: 180, dcAvg: 120, dc10to80: 28, charge15Min: 155, oneStopRange: 455, roadtripScore: 4.0, autocharge: false, plugCharge: false, portLoc: "Sağ Arka", acMax: 22, acPhase: "3-Faz", acTime: "4.5 sa", v2l: "Var", v2h: false, heatPump: true, wltpCons: 183, drive: "RWD", powerKw: 160, powerHp: 218, torque: 350, accel: 7.8, topSpeed: 185, body: "SUV", seg: "C", seats: 5, dims: "4599×1886×1676", wheelbase: 2890, trunk: 441, frunk: 0, trunkFold: 1385, weight: 2140, maxWeight: 2600, towBraked: 1500, towUnbraked: 750, roofLoad: 75, turnCircle: 11.0 }),
    t10f: base({ brand: "TOGG", model: "T10F", deGross: 45590, wltp: 623, evdbRange: 490, batNet: 88.5, batGross: 92.0, arch: "400V", chem: "NMC", precond: true, navPrecond: true, warranty: "8 yıl / 160.000 km", dcMax: 180, dcAvg: 120, dc10to80: 28, charge15Min: 180, oneStopRange: 540, roadtripScore: 4.5, autocharge: false, plugCharge: false, portLoc: "Sağ Arka", acMax: 22, acPhase: "3-Faz", acTime: "4.5 sa", v2l: "Var", v2h: false, heatPump: true, wltpCons: 153, drive: "RWD", powerKw: 160, powerHp: 218, torque: 350, accel: 7.4, topSpeed: 190, body: "Sedan", seg: "D", seats: 5, dims: "4830×1880×1450", wheelbase: 2890, trunk: 525, frunk: 0, trunkFold: 525, weight: 2050, maxWeight: 2500, towBraked: 1500, towUnbraked: 750, roofLoad: 75, turnCircle: 11.0 })
  };

  // Kayıt üretici (ev-research-premium.js ile aynı mantık).
  // ok: doğrulanan alanlar (boşlukla ayrılmış). m: { src, from, to, def, dateEst }
  function R(id, b, variant, fields, ok, m) {
    const r = { ...b, ...fields, id, variant };
    const okSet = new Set(ok.split(/\s+/).filter(Boolean));
    if (fields.powerKw && !fields.powerHp) {
      r.powerHp = Math.round(fields.powerKw * 1.35962);
      if (okSet.has("powerKw")) okSet.add("powerHp");
    }
    // EVDB menzili ve ona bağlı yol değerleri: yakın varyantın oranıyla ölçeklenir (her zaman ≈).
    if (fields.wltp && !fields.evdbRange) {
      const k = fields.wltp / b.wltp;
      r.evdbRange = Math.round(b.evdbRange * k);
      r.oneStopRange = Math.round(b.oneStopRange * k);
    }
    if (fields.wltp && fields.batNet && !fields.wltpCons && !okSet.has("wltpCons")) {
      r.wltpCons = Math.round((fields.batNet * 1000) / fields.wltp * 1.08);
    }
    const est = SPEC.filter((k) => !okSet.has(k));
    if (m.dateEst) est.push("salesPeriod");
    return Object.assign(r, {
      default: m.def !== false,
      availFrom: m.from,
      availTo: m.to || null,
      src: m.src,
      checked: "2026-12-09",
      est
    });
  }

  const recs = [
    // ===================== VOLKSWAGEN =====================
    // Eski ID.3 (47, 48): 04/2026'da ID.3 Neo ile değişti.
    R(47, B.id3, "Pro S (77 kWh RWD, facelift öncesi)", {}, "batNet batGross drive body seats", { src: [S.elId3Neo, S.ievId3Neo], from: "2023-06", to: "2026-03", def: false, dateEst: true }),
    R(48, B.id3, "GTX Performance (79 kWh RWD, facelift öncesi)", { deGross: 52295, wltp: 594, evdbRange: 475, batNet: 79.0, batGross: 84.0, dcMax: 185, dcAvg: 135, dc10to80: 26, charge15Min: 198, oneStopRange: 535, acTime: "8.5 sa", wltpCons: 147, powerKw: 240, powerHp: 326, torque: 545, accel: 5.7, topSpeed: 200, weight: 1985, maxWeight: 2350 }, "batNet batGross powerKw drive body seats", { src: [S.elId3Neo, S.ievId3Neo], from: "2024-03", to: "2026-03", def: false, dateEst: true }),
    // ID.3 Neo (sipariş 04/2026)
    R(400, B.neo, "Trend (50 kWh RWD, 125 kW)", { deGross: 33995, wltp: 400, batNet: 50.0, batGross: 52.0, chem: "LFP", powerKw: 125, dcMax: 100, dc10to80: 24, torque: 310, accel: 8.2 }, "deGross batNet powerKw dcMax dc10to80 drive body seats", { src: [S.elId3Neo, S.ievId3Neo, S.vwId3Neo], from: "2026-04" }),
    R(401, B.neo, "Life (58 kWh RWD, 140 kW)", { deGross: 39195, wltp: 492, batNet: 58.0, batGross: 59.0, chem: "LFP", powerKw: 140, dcMax: 133, dc10to80: 26, torque: 310, accel: 7.6 }, "deGross wltp batNet powerKw drive body seats", { src: [S.ievId3Neo, S.abId3Neo], from: "2026-04" }),
    R(402, B.neo, "Life (79 kWh RWD, 170 kW)", { deGross: 44995, wltp: 630, batNet: 79.0, powerKw: 170 }, "deGross wltp batNet powerKw dcMax dc10to80 drive body seats", { src: [S.ievId3Neo, S.vwId3Neo, S.abId3Neo], from: "2026-04" }),

    // ID. Polo (sipariş 05/2026; Trend yaz 2026; GTI 10/2026)
    R(403, B.polo, "Trend (37 kWh FWD, 85 kW)", { deGross: 24995, wltp: 334, batNet: 37.0, batGross: 38.5, chem: "LFP", powerKw: 85, dcMax: 90, dc10to80: 25, torque: 250, accel: 11.0, topSpeed: 130, acTime: "4.0 sa" }, "deGross wltp batNet powerKw dcMax drive body seats", { src: [S.webPolo, S.bsPolo, S.vwPolo], from: "2026-07", dateEst: true }),
    R(404, B.polo, "Life (52 kWh FWD, 155 kW)", { deGross: 33795, wltp: 454, batNet: 52.0, powerKw: 155, wltpCons: 140 }, "deGross wltp batNet powerKw wltpCons drive body seats", { src: [S.vwPolo, S.bsPolo], from: "2026-05" }),
    R(405, B.polo, "GTI (52 kWh FWD, 166 kW)", { deGross: 39995, wltp: 424, batNet: 52.0, powerKw: 166, torque: 290, accel: 6.8, topSpeed: 175 }, "deGross batNet powerKw drive body seats", { src: [S.elPoloGti], from: "2026-10" }),

    // ID. Cross (sipariş 07/2026; 37 kWh 10/2026)
    R(406, B.cross, "Trend (37 kWh FWD, 85 kW)", { deGross: 27995, wltp: 316, batNet: 37.0, batGross: 38.5, chem: "LFP", powerKw: 85, dcMax: 90, dc10to80: 25, torque: 250, accel: 12.0, topSpeed: 150, acTime: "4.0 sa" }, "deGross wltp batNet powerKw drive body seats", { src: [S.ecoCross, S.elCross], from: "2026-10" }),
    R(407, B.cross, "Life (52 kWh FWD, 155 kW)", { deGross: 36525, wltp: 427, batNet: 52.0, powerKw: 155 }, "deGross wltp batNet powerKw drive body seats", { src: [S.elCross, S.amsCross, S.ecoCross], from: "2026-07" }),

    // ID.4 (Pure/Pro/GTX; ID. Tiguan 2027'de gelecek, ID.4 hâlâ sipariş edilebilir)
    R(49, B.id4, "Pro (77 kWh RWD)", {}, "batNet batGross powerKw drive body seats", { src: [S.vwNewsId4, S.elIdPraemie], from: "2023-10" }),
    R(415, B.id4, "Pure (58 kWh RWD)", { deGross: 40335, wltp: 445, batNet: 58.0, batGross: 59.0, powerKw: 125, torque: 310, accel: 9.0, topSpeed: 160, dcMax: 165, dc10to80: 28, weight: 2050 }, "deGross drive body seats", { src: [S.elIdPraemie], from: "2024-01", dateEst: true }),
    R(416, B.id4, "GTX (79 kWh AWD)", { deGross: 53255, wltp: 531, batNet: 79.0, batGross: 84.0, powerKw: 250, torque: 679, accel: 5.4, dcMax: 185, dc10to80: 26, drive: "AWD", weight: 2250, towBraked: 1200 }, "deGross powerKw drive body seats", { src: [S.elIdPraemie, S.vwNewsId4], from: "2023-10", dateEst: true }),
    // ID.5: üretimi sona eriyor (10/2026 duyuru), stoktan hâlâ satılıyor
    R(50, B.id5, "Pro (77 kWh RWD)", {}, "batNet batGross powerKw drive body seats", { src: [S.vwNewsId4, S.vwId5, S.pcwId5], from: "2023-10" }),

    // ID. Tiguan (sipariş 10/2026, teslim 2027 başı)
    R(408, B.tig, "(58 kWh RWD, 140 kW)", { deGross: 42695, wltp: 450, batNet: 58.0, batGross: 59.0, chem: "LFP", powerKw: 140, accel: 8.5, topSpeed: 160, towBraked: 1800, dcMax: 135, dc10to80: 26 }, "deGross wltp batNet chem powerKw accel topSpeed towBraked drive body seats", { src: [S.elTiguan, S.adacTiguan], from: "2026-10" }),
    R(409, B.tig, "(77 kWh RWD, 210 kW)", { deGross: 51350, wltp: 600, batNet: 77.0, powerKw: 210 }, "deGross wltp batNet chem powerKw towBraked drive body seats", { src: [S.amsTiguan, S.elTiguan], from: "2026-10" }),
    R(410, B.tig, "4MOTION (77 kWh AWD, 220 kW)", { deGross: 53775, wltp: 560, batNet: 77.0, powerKw: 220, accel: 6.3, drive: "AWD", weight: 2240 }, "deGross wltp batNet chem powerKw accel towBraked drive body seats", { src: [S.amsTiguan, S.elTiguan], from: "2026-10" }),

    // ID.7 / ID.7 Tourer
    R(51, B.id7, "Pro (77 kWh RWD)", {}, "batNet batGross powerKw drive body seats", { src: [S.vwId7, S.vwId7t], from: "2023-08" }),
    R(52, B.id7s, "Pro S (86 kWh RWD)", {}, "batNet batGross powerKw drive body seats", { src: [S.vwId7, S.vwId7t], from: "2024-05", dateEst: true }),
    R(53, B.id7t, "Pro S (86 kWh RWD)", { deGross: 60295, wltp: 688 }, "deGross wltp batNet batGross powerKw drive body seats", { src: [S.vwId7t], from: "2024-05", dateEst: true }),
    R(411, B.id7t, "Pro (77 kWh RWD)", { deGross: 55305, wltp: 587, batNet: 77.0, batGross: 82.0, dcMax: 175, dc10to80: 28, acTime: "8.25 sa", weight: 2190 }, "deGross wltp batNet powerKw drive body seats", { src: [S.vwId7t], from: "2024-05", dateEst: true }),
    R(412, B.id7t, "GTX (86 kWh AWD, 250 kW)", { deGross: 64635, wltp: 596, powerKw: 250, torque: 679, accel: 5.5, drive: "AWD", weight: 2330, towBraked: 1200 }, "deGross wltp batNet powerKw drive body seats", { src: [S.vwId7gtx, S.vwId7t], from: "2024-09", dateEst: true }),

    // ID.Buzz (Modellpflege, sipariş 04/2026)
    R(54, B.buzz, "LWB Pro (86 kWh RWD)", {}, "batNet powerKw drive body seats", { src: [S.amsBuzz, S.elBuzz], from: "2024-06", dateEst: true }),
    R(413, B.buzz, "Pro 4MOTION (79 kWh AWD, 250 kW)", { deGross: 60820, wltp: 410, batNet: 79.0, batGross: 84.0, powerKw: 250, torque: 560, accel: 6.6, drive: "AWD", seats: 5, dims: "4712×1985×1927", wheelbase: 2988, trunk: 1121, trunkFold: 2205, weight: 2700, towBraked: 1800 }, "batNet powerKw drive body", { src: [S.elBuzz, S.acBuzz], from: "2026-04" }),
    R(414, B.buzz, "GTX LWB (86 kWh AWD, 250 kW)", { deGross: 70049, wltp: 444, powerKw: 250, torque: 560, accel: 6.5, drive: "AWD", weight: 2800, towBraked: 1800 }, "deGross batNet powerKw drive body", { src: [S.acBuzz, S.amsBuzz], from: "2024-09", dateEst: true }),

    // ===================== CUPRA =====================
    // Born Facelift (sipariş 04/2026): 58 artık facelift VZ
    R(58, B.born, "VZ (79 kWh RWD, facelift)", { deGross: 50990, wltp: 600 }, "deGross batNet batGross powerKw drive body seats", { src: [S.adacBorn, S.abBorn, S.amsBorn], from: "2026-04" }),
    R(417, B.born, "Plus (58 kWh RWD, 140 kW)", { deGross: 39990, wltp: 460, batNet: 58.0, batGross: 59.0, powerKw: 140, torque: 310, accel: 7.8, topSpeed: 160, dcMax: 135, dc10to80: 28, weight: 1900 }, "deGross batNet powerKw drive body seats", { src: [S.abBorn, S.ievBorn], from: "2026-04" }),
    R(418, B.born, "Endurance (79 kWh RWD, 170 kW)", { deGross: 45990, wltp: 620, powerKw: 170, torque: 545, accel: 6.8, topSpeed: 160, wltpCons: 141 }, "deGross batNet batGross powerKw drive body seats", { src: [S.abBorn, S.ievBorn], from: "2026-04" }),
    // Tavascan 2026
    R(59, B.tav, "Endurance (77 kWh RWD)", { deGross: 54400, wltp: 547 }, "deGross batNet batGross powerKw drive body seats", { src: [S.ecoTav, S.cupraTav], from: "2024-03", dateEst: true }),
    R(419, B.tav, "VZ (77 kWh AWD, 250 kW)", { deGross: 58950, wltp: 517, powerKw: 250, torque: 545, accel: 5.5, drive: "AWD", wltpCons: 167, weight: 2260, towBraked: 1200 }, "deGross batNet batGross powerKw drive body seats", { src: [S.cupraTav, S.ecoTav], from: "2024-03", dateEst: true }),
    R(420, B.tav, "(58 kWh RWD, 140 kW)", { deGross: 49900, wltp: 450, batNet: 58.0, batGross: 59.0, chem: "LFP", powerKw: 140, torque: 310, accel: 8.5, topSpeed: 160, weight: 2090 }, "deGross batNet chem powerKw drive body seats", { src: [S.ecoTav, S.autoTav], from: "2026-04", dateEst: true }),
    // Raval (sipariş 04/2026'dan itibaren kademeli)
    R(421, B.raval, "(37 kWh FWD, 85 kW)", { deGross: 25950, wltp: 300, batNet: 37.0, batGross: 38.5, chem: "LFP", powerKw: 85, dcMax: 90, dc10to80: 25, torque: 250, accel: 11.0, topSpeed: 130, acTime: "4.0 sa" }, "deGross batNet powerKw drive body seats", { src: [S.cupraRaval, S.ievRaval], from: "2026-09", dateEst: true }),
    R(422, B.raval, "Plus (37 kWh FWD, 99 kW)", { deGross: 29850, wltp: 328, batNet: 37.0, batGross: 38.5, chem: "LFP", powerKw: 99, dcMax: 90, dc10to80: 25, torque: 250, accel: 9.5, topSpeed: 140, acTime: "4.0 sa" }, "deGross wltp batNet powerKw drive body seats", { src: [S.abRaval, S.cupraRaval], from: "2026-07" }),
    R(423, B.raval, "Endurance (52 kWh FWD, 155 kW)", { deGross: 34790, wltp: 445, batNet: 52.0, powerKw: 155 }, "deGross wltp batNet powerKw drive body seats", { src: [S.ievRaval, S.cupraRaval], from: "2026-04" }),
    R(424, B.raval, "VZ (52 kWh FWD, 166 kW)", { deGross: 39990, wltp: 440, batNet: 52.0, powerKw: 166, accel: 6.8, topSpeed: 175 }, "deGross wltp batNet powerKw drive body seats", { src: [S.ievRaval, S.cupraRaval], from: "2026-04" }),

    // ===================== TOGG =====================
    // Almanya satış başlangıcı 29.09.2025 (V2 RWD Long Range); V1 Standard Range 01/2026 (ADAC)
    R(425, B.t10x, "V1 RWD Standard Range (52.4 kWh)", { deGross: 34295, wltp: 314, batNet: 52.4, batGross: 55.0, chem: "LFP", powerKw: 160, dcMax: 150, dc10to80: 28, weight: 1980 }, "deGross batNet powerKw drive body seats", { src: [S.adacT10xV1, S.ievTogg], from: "2026-01" }),
    R(426, B.t10x, "V2 RWD Long Range (88.5 kWh)", { deGross: 46190, wltp: 523, powerKw: 160 }, "deGross wltp powerKw drive body seats", { src: [S.webTogg, S.amsTogg, S.elTogg], from: "2025-09" }),
    R(427, B.t10f, "V2 RWD Long Range (88.5 kWh)", { deGross: 45590, wltp: 623, powerKw: 160 }, "deGross wltp powerKw drive body seats", { src: [S.webTogg, S.elTogg, S.amsTogg], from: "2025-09" })
  ];

  window.EV_EXTRA = (window.EV_EXTRA || []).concat(recs);
})();
