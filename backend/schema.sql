CREATE TABLE IF NOT EXISTS booth_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  caption TEXT NOT NULL,
  delay INTEGER NOT NULL CHECK (delay IN (3, 5, 10))
);
INSERT OR IGNORE INTO booth_settings VALUES (1, 'ss4cut', 3);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('admin', 'kiosk')),
  expires INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
