import { supabase } from '../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  let query = supabase.from('artworks').select('id, source_id, title, artist, year, movement, origin, medium, museum, image_url_hd, image_url_3d, dimensions, description, tags, highlight, source_api, room_id')

  if (req.query.movement) {
    query = query.or(`movement.ilike.%${req.query.movement}%,origin.ilike.%${req.query.movement}%`)
  }
  if (req.query.artist) query = query.ilike('artist', `%${req.query.artist}%`)
  if (req.query.search) {
    query = query.or(
      `title.ilike.%${req.query.search}%,artist.ilike.%${req.query.search}%,description.ilike.%${req.query.search}%`
    )
  }
  if (req.query.room) query = query.eq('room_id', parseInt(req.query.room))

  query = query.order('year', { ascending: true, nullsFirst: false })

  if (req.query.limit) {
    const offset = parseInt(req.query.offset || 0)
    const limit = parseInt(req.query.limit)
    query = query.range(offset, offset + limit - 1)
  }

  const { data, error } = await query
  if (error) return res.status(500).json({ error: error.message })

  res.json(data)
}
