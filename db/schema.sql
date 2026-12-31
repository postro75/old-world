CREATE TABLE persons (
  slug TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  years TEXT NOT NULL,
  culture TEXT NOT NULL CHECK (culture IN ('grecja','rzym')),
  school TEXT NOT NULL,
  bio_certainty TEXT NOT NULL CHECK (bio_certainty IN ('zrodlowa','tradycja')),
  main_works TEXT NOT NULL
);

CREATE TABLE works (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  original_title TEXT NOT NULL,
  culture TEXT NOT NULL CHECK (culture IN ('grecja','rzym')),
  genre TEXT NOT NULL,
  year_label TEXT NOT NULL,
  year_approx INTEGER,
  dating_certainty TEXT NOT NULL,
  preservation TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('kanon','dodatek','filozof')),
  author_name TEXT NOT NULL,
  author_slug TEXT REFERENCES persons(slug),
  opening_note TEXT
);

CREATE INDEX idx_works_culture_genre ON works(culture, genre);
CREATE INDEX idx_works_year ON works(year_approx);

CREATE TABLE editions (
  id INTEGER PRIMARY KEY,
  work_slug TEXT NOT NULL REFERENCES works(slug),
  archive_id TEXT NOT NULL,
  title TEXT NOT NULL,
  year INTEGER,
  details_url TEXT NOT NULL,
  pdf_url TEXT NOT NULL,
  pdf_mb REAL,
  basis TEXT NOT NULL
);

CREATE TABLE polish_editions (
  id INTEGER PRIMARY KEY,
  work_slug TEXT NOT NULL REFERENCES works(slug),
  title TEXT NOT NULL,
  publisher TEXT NOT NULL,
  year INTEGER,
  bn_record TEXT NOT NULL
);
