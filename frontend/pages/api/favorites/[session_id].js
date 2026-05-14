import { supabase } from '../../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const { data: favs } = await supabase
    .from('favorites')
    .select('artwork_id')
    .eq('session_id', req.query.session_id)

  if (!favs || favs.length === 0) return res.json([])

  const artworkIds = favs.map((f) => f.artwork_id)

  const { data: artworks } = await supabase
    .from('artworks')
    .select('id, source_id, title, artist, year, movement, origin, medium, museum, image_url_hd, description, tags, highlight')
    .in('id', artworkIds)

  res.json(artworks || [])
}
