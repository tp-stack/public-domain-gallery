import { supabase } from '../../../lib/supabase'

export default async function handler(req, res) {
  if (req.method === 'POST') {
    const { session_id, artwork_id } = req.body
    if (!session_id || !artwork_id) {
      return res.status(400).json({ error: 'session_id and artwork_id required' })
    }

    const { data: existing } = await supabase
      .from('favorites')
      .select('id')
      .eq('session_id', session_id)
      .eq('artwork_id', artwork_id)
      .maybeSingle()

    if (existing) {
      await supabase.from('favorites').delete().eq('id', existing.id)
      return res.json({ favorited: false })
    }

    await supabase.from('favorites').insert({ session_id, artwork_id })
    return res.json({ favorited: true })
  }

  res.status(405).end()
}
