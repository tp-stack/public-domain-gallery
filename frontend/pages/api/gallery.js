import { supabase } from '../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const { data: layout, error } = await supabase
    .from('gallery_layout')
    .select('*')
    .order('sort_order')

  if (error) return res.status(500).json({ error: error.message })

  const rooms = (layout || []).map((r) => ({
    id: r.id,
    name: r.name,
    movement: r.movement,
    artwork_ids: r.artwork_ids || [],
    style: r.style || {},
  }))

  res.json({
    name: 'The Public Domain Masterpiece Gallery',
    rooms: rooms.length,
    layout: rooms,
    featured_artwork: layout?.[0]?.id || null,
    entrance: layout?.[0]?.id || null,
  })
}
