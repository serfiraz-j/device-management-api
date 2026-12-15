# ADR-0005 · Cihaz listesi

Kabul edildi. Postman ve Fleet State doğrudan dizi okuduğu için gövdeyi koruyoruz.
Toplam sayıyı X-Total-Count başlığıyla gönderiyoruz. Boş sayfada da toplam gerekir.
Tek SQL ifadesi sayım ve sayfa için aynı veriyi görür. Varsayılan limit 50 olduğu
için tüm kayıtları isteyen istemciler offset artırmalıdır. Büyük offset maliyeti
ve eşzamanlı silmelerde satır kaçırma riski büyüdüğünde cursor değerlendirilecek.
