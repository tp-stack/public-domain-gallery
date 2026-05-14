-- gallery_layout table (already created by SQL script)
CREATE TABLE IF NOT EXISTS public.gallery_layout (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  movement TEXT,
  origin TEXT,
  description TEXT,
  artwork_ids uuid[] DEFAULT '{}',
  style JSONB DEFAULT '{}',
  sort_order INTEGER DEFAULT 0
);

ALTER TABLE public.gallery_layout ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read gallery_layout" ON public.gallery_layout FOR SELECT USING (true);

-- favorites table
CREATE TABLE IF NOT EXISTS public.favorites (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id TEXT NOT NULL,
  artwork_id UUID NOT NULL REFERENCES public.artworks(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(session_id, artwork_id)
);

ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow manage favorites by session" ON public.favorites
  USING (session_id = current_setting('app.session_id', true));

-- Indexes
CREATE INDEX IF NOT EXISTS idx_artworks_room_id ON public.artworks(room_id);
CREATE INDEX IF NOT EXISTS idx_artworks_source_id ON public.artworks(source_id);
CREATE INDEX IF NOT EXISTS idx_artworks_highlight ON public.artworks(highlight) WHERE highlight = true;
CREATE INDEX IF NOT EXISTS idx_favorites_session ON public.favorites(session_id);
