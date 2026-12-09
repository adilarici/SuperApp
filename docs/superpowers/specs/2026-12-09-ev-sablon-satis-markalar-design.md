# EV Modülü — Kolon Şablonları, Satış Dönemi, Yeni Marka Modelleri (Kısa Tasarım)

Tarih: 2026-12-09 · Önceki tasarım: `2026-12-09-ev-veri-arastirma-design.md` (≈ kuralları burada da geçerli)

## Amaç ve neden
1. **Kolon şablonları.** Kullanıcı kolonlarını her seferinde yeniden seçmek istemiyor. Seçtiği kolonları adlı şablonlar olarak kaydedip tek tıkla geri yükleyebilmeli.
2. **Satış dönemi kolonu.** Her araç için Almanya'da hangi tarihten hangi tarihe satıldığı görünmeli. Bu, kataloğun tamamı (102 araç ve yeni eklenecekler) için yapılacak.
3. **Yeni marka modelleri.** MG, Volvo, Audi, Mercedes, BMW ve BYD markalarının Almanya'da şu an satılan bütün EV varyantları kataloğa ve varsayılan listeye eklenecek.

## Hedefler
- **Şablonlar.** Kolon panelinde bir ad kutusu ve "Şablon olarak kaydet" düğmesi olacak. Kayıtlı şablonlar hazır şablonların yanında ayrı düğmeler olarak görünecek; her birinde sil (✕) düğmesi bulunacak. Aynı adla kaydedilen şablon eskisinin üzerine yazılır. Şablonlar `localStorage` içinde `evdb_platform_custom_presets_v1` anahtarında tutulacak.
- **Satış dönemi.** Ham veriye iki alan eklenecek: `availFrom: "YYYY-MM"` ve `availTo: "YYYY-MM" | null` (`null` hâlâ satışta demek). Bu alanlardan yeni bir kolon türeyecek: `salesPeriod`. Gösterim biçimi "03/2026'dan beri" ya da "02/2022 – 02/2025" olacak. Kolona göre sıralama `availFrom` değerine göre yapılacak. Veri yoksa kolonda "Bilinmiyor" yazacak ve hücre ≈ ile işaretlenecek. `availTo` geçmiş bir tarihse `onSale: false` kendiliğinden türetilecek ve "Satışta değil" rozeti çıkacak.
- **Yeni araçlar.** Mevcut 23 aracın id'leri korunacak ve araştırılarak güncellenecek. Katalogda olmayan güncel varyantlara yeni id verilecek (Audi/BMW/Mercedes/Volvo 200–299, BYD/MG 300–399) ve `default: true` işaretlenecek. Mevcut 23 araçtan hâlâ satışta olanlar da `default: true` olacak. Kullanıcının kayıtlı araç listesi olsa bile yeni varsayılan araçlar listesine bir kez eklenecek. Bunun için daha önce sunulmuş varsayılan id'lerin kümesi `evdb_platform_defaults_offered_v2` anahtarında tutulacak (yalnızca en büyük id'yi tutmak, varsayılana yükseltilen mevcut araçları ve dosyaların farklı sırada gelmesini kaçırıyordu).
- Kaynak, kontrol tarihi ve ≈ kuralları 1. aşamadakiyle aynı kalacak.

## Hedef dışı
- Şablonları dosyaya aktarmak ya da başka tarayıcıya taşımak. Şablonlar her tarayıcıda ve her açılış yolunda (çift tık ya da localhost) ayrı saklanır.
- Bu altı marka dışındaki markalara yeni model eklemek. Diğer araçların teknik değerlerini araştırmak eski 2. aşamanın işi, ayrıca yapılacak.

## Yaklaşımlar
- **Şablonlar:** A) Adlı şablonlar (seçilen). B) Seçimi koda varsayılan olarak yazmak. C) Kalıcılık hatası avı. Kullanıcı A'yı seçti.
- **Yeni modeller:** A) Güncel bütün varyantları araştırıp eklemek (seçilen). B) Sadece mevcut 23 aracı listeye almak. Kullanıcı A'yı seçti.

## Kararlar (Claude'un önerisi, düzeltilebilir)
- **İş bölümü.** Kod (şablonlar, satış dönemi kolonu, yeni araçların listeye otomatik eklenmesi) bu oturumda yapılacak. Araştırma büyük olduğu için ayrı oturumlara bölünecek:
  - (a) Alman/İsveç markaları: Audi, BMW, Mercedes, Volvo
  - (b) Çin/İngiliz markaları: BYD, MG
  - (c) Katalogdaki diğer araçların satış dönemleri
- **Varsayılan listeye girecekler.** Yalnızca şu an satışta olan varyantlar. Satıştan kalkmış ama katalogda zaten bulunan araçlar silinmez, "Satışta değil" rozetiyle kalır.
- **Kolonun yeri.** `salesPeriod` kolonu "Fiyat & Vergi" kategorisine girecek ve "Varsayılan" hazır şablonuna eklenecek.
- **Ön koşul.** Yeni araçlar için zorunlu alanlar: `brand, model, variant, deGross, wltp, evdbRange, batNet, src, checked, availFrom`. Bulunamayan teknik alanlar yakın varyanttan kopyalanır ve `est` listesine eklenir, çünkü tablo sayı bekliyor.
