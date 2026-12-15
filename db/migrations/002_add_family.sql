ALTER TABLE devices
  ADD COLUMN IF NOT EXISTS family TEXT
  CHECK (family IS NULL OR family IN ('ventilator', 'container'));
