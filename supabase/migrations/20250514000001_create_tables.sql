CREATE TABLE IF NOT EXISTS artworks (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  artist TEXT NOT NULL,
  year INTEGER,
  movement TEXT,
  origin TEXT,
  medium TEXT,
  museum TEXT,
  image_url TEXT,
  dimensions TEXT,
  description TEXT,
  description_long TEXT,
  audio_narration TEXT,
  tags JSONB DEFAULT '[]',
  highlight BOOLEAN DEFAULT false,
  room_id TEXT,
  source_api TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS gallery_layout (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  movement TEXT NOT NULL,
  artwork_ids JSONB DEFAULT '[]',
  style JSONB DEFAULT '{}',
  position JSONB DEFAULT '{}',
  sort_order INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS favorites (
  session_id TEXT,
  artwork_id TEXT REFERENCES artworks(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (session_id, artwork_id)
);

CREATE INDEX IF NOT EXISTS idx_artworks_movement ON artworks(movement);
CREATE INDEX IF NOT EXISTS idx_artworks_artist ON artworks(artist);
