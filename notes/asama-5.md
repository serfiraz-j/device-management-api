# Liste sorguları

CI çalışması 49659782364, PostgreSQL 18, db/explain-list.sql. Test veritabanına
10.000 sentetik satır ekledim ve ANALYZE sonrasında iki sorguyu çalıştırdım.
100 bakım kaydını seçen sorguda idx_devices_status ile Index Scan ve ardından
sıralama görüldü (0,114 ms). Son bir dakikayı tarihe göre tersten okurken
idx_devices_last_seen ile Index Scan Backward kullanıldı (50 satır, 0,029 ms).
İlk sorguda iki indeks birlikte kullanılmadı. İkinci sorgu zaman indeksini
ayrı ölçer. Bu süreler HTTP isteğinin tamamını veya yoğun üretim yükünü temsil etmez.
Küçük tabloda ve sık görülen ACTIVE değerinde planlayıcı sıralı taramayı seçebilir.
