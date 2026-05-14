import { supabase } from '../../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const { data, error } = await supabase
    .from('artworks')
    .select('id, source_id, title, artist, year, movement, origin, medium, museum, image_url_hd, image_url_3d, dimensions, description, description_long, audio_narration, tags, highlight, source_api, room_id')
    .eq('source_id', req.query.id)
    .single()

  if (error) return res.status(404).json({ error: 'Artwork not found' })

  res.json(data)
}
