# ADR-0004: Veritabanı migration yönetimi

**Durum:** Kabul edildi

## Bağlam

Kalıcı PostgreSQL volume'ünde `db/schema.sql` yalnız ilk kurulumda çalışıyor. Yeni cihaz ailesi alanını eski kayıtları silmeden eklemek gerekiyor.

## Karar

`db/migrations/` içindeki sıralı SQL dosyaları `schema_migrations` tablosunda takip ediliyor. API her başlangıçta önce migration'ları çalıştırıyor, ardından HTTP dinlemeye geçiyor. Aynı dosya ikinci kez uygulanmıyor. İşlemler transaction ve advisory lock içinde yürütülüyor.

## Sonuçlar

- Mevcut veriler korunur; eski Docker volume'ü silmeye gerek yoktur.
- Manuel tekrar için `npm run migrate` çalıştırılabilir.
- Migration başarısız olursa API eski şemayla sunulmaz, başlangıç hata verir.
- Yeni migration için yeni bir dosya açılır; önceki migration dosyaları değiştirilmez.
