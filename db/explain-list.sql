BEGIN;
INSERT INTO devices(name, serial_number, status, last_seen)
SELECT 'Plan test', 'PLAN-' || i,
       CASE WHEN i % 100 = 0 THEN 'MAINTENANCE' ELSE 'ACTIVE' END,
       now() - i * interval '1 second'
FROM generate_series(1,10000) i;
ANALYZE devices;
EXPLAIN ANALYZE SELECT * FROM devices WHERE status='MAINTENANCE' ORDER BY last_seen DESC NULLS LAST, id LIMIT 50;
EXPLAIN ANALYZE SELECT * FROM devices WHERE last_seen > now() - interval '1 minute' ORDER BY last_seen DESC LIMIT 50;
ROLLBACK;
