# EV Karşılaştırma Modülü — Veri Araştırması ve Onarım (Kısa Tasarım)

Tarih: 2026-12-09

## Amaç ve neden
EV karşılaştırma tablosundaki araç listesi ve teknik değerler gerçek kaynaklara dayansın. Gemini sürümünde ilk 29 aracın fiyat ve WLTP değerleri aramayla bulunmuştu. Geri kalan değerler modelin tahminiydi, hava koşulu menzilleri de sabit çarpanlarla türetilmişti. Gemini'nin son yanıtı da yarıda kesildiği için sayfa şu an hiç çalışmıyor.

## Hedefler
1. **Dosyayı onarmak.** `getBrandBadgeClass` hatası düzeltilecek. Kayıp katalog arama ve ekleme alanı ile şu düğmeler geri gelecek: "Tümünü Yükle", "Varsayılana Dön", "CSV İndir". Tekrarlanan ve ölü kod (`getFilteredAndSortedCars` kopyası, `renderTable`) temizlenecek.
2. **Veriyi koddan ayırmak.** Katalog `modules/ev/data/ev-catalog.js` dosyasına taşınacak (`window.EV_CATALOG = [...]`). Dosya JSON yerine JS olacak, çünkü sayfa çift tıkla (`file://`) açıldığında `fetch` çalışmaz.
3. **Değerleri web araştırmasıyla doğrulamak ve düzeltmek.** Her araç için kaynak ve kontrol tarihi tutulacak.
4. **Doğrulanmış ve tahmini değeri ayırt etmek.** Kaynağı olmayan ya da formülle türetilen hücreler tabloda soluk ve `≈` işaretiyle gösterilecek. Üzerine gelince "tahmini" notu çıkacak.

## Hedef dışı
- EV Database sayfalarını toplu ve otomatik çekmek. Site bunu yasaklıyor.
- SuperApp'in ana kabuğu. Bu ayrı bir adım olacak, sırası gelince konuşulacak.
- Yeni kolon veya özellik eklemek.

## Kaçınılacaklar (çalışsa bile başarısızlık sayılır)
- Tahmini bir değeri doğrulanmış gibi göstermek.
- Mevcut `localStorage` kayıtlarını bozmak. Favoriler, seçili araçlar ve kolon tercihleri korunacak. Araç `id` değerleri değişmeyecek.

## Yaklaşımlar
- **A — Web araştırması (seçilen).** Değerler kamuya açık kaynaklardan araştırılıp düzeltilir: üretici siteleri, ADAC, Autobild, arama sonuçlarındaki EVDB özetleri. Kaynak tabloda belirtilir.
- **B — Elle giriş ekranı.** Kullanıcı değerleri EVDB'den bakıp girer. Doğruluk birebirdir ama giriş emeği kullanıcıdadır. Şimdilik seçilmedi, ileride eklenebilir.
- **C — EVDB'den otomatik çekim.** Sitenin kurallarına aykırı olduğu için elendi.

## Kararlar (Claude'un önerisi, düzeltilebilir)
- **Aşamalı ilerleme.** 1. aşamada MG4 ve varsayılan 29 araç (id 0–28) ele alınır. 2. aşamada katalogdaki diğer 73 araç ele alınır. Her aşamanın sonunda kullanıcı tabloya bakar.
- **Sadece EVDB'de bulunan ölçüler.** Soğuk ve ılıman hava menzil kırılımları, 15 dk şarj menzili, 1-Stop menzili ve uzun yol puanı başka kaynaklarda yayımlanmıyor. Bunlar EVDB değeri arama sonuçlarında açıkça bulunursa alınır, bulunamazsa `≈ tahmini` olarak bırakılır. CO₂ kolonu 0 kalır, çünkü elektrikli araçlar için doğru değer bu.
- **Fiyat.** Almanya için üreticinin önerdiği brüt liste fiyatı (UPE) kullanılır. Aralık 2026'da Almanya'da satılmayan bir varyant "satışta değil" notuyla işaretlenir, katalogdan silinmez.
- **Araştırmanın ölçeği.** Bir oturumda bir aşama yapılır. Araştırma web araması ve tek tek sayfa okuma ile yapılır, EVDB'de toplu tarama yapılmaz.

## Uygulayıcıya kalanlar
Kaynak notlarının tam biçimi, `≈` işaretinin görsel ayrıntısı ve dosyanın kod içinde nasıl bölüneceği.
