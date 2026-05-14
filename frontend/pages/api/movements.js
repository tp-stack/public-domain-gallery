import { supabase } from '../../lib/supabase'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end()

  const { data, error } = await supabase
    .from('artworks')
    .select('movement, origin')

  if (error) return res.status(500).json({ error: error.message })

  const counts = {}
  for (const row of data) {
    let m = row.movement
    if (m && m.startsWith('[')) {
      try { m = JSON.parse(m)[0] } catch { m = m.replace(/[\[\]"]/g, '').split(',')[0].trim() }
    }
    const key = m?.trim() || row.origin?.trim() || 'Unknown'
    counts[key] = (counts[key] || 0) + 1
  }

  const result = Object.entries(counts)
    .map(([movement, count]) => ({ movement, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 50)

  res.json(result)
}
