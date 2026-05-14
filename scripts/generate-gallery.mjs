import { createClient } from '../frontend/node_modules/@supabase/supabase-js/dist/module/index.js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing env vars')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

function cleanMovement(m) {
  if (!m || m === 'Unknown') return null
  if (typeof m === 'string' && m.startsWith('[')) {
    try { return JSON.parse(m)[0] || null }
    catch { return m.replace(/[\[\]"]/g, '').split(',')[0].trim() }
  }
  return typeof m === 'string' ? m.replace(/^"|"$/g, '').trim() : m
}

const ROOM_STYLES = {
  'Renaissance': { wall_color: '#F5F0E8', floor: 'marble', lighting: 'warm', ambience: 'classical' },
  'Baroque': { wall_color: '#2C1810', floor: 'dark_wood', lighting: 'dramatic', ambience: 'theatrical' },
  'Romanticism': { wall_color: '#3A2D2D', floor: 'dark_wood', lighting: 'moody', ambience: 'dramatic' },
  'Impressionism': { wall_color: '#E8E0D0', floor: 'light_oak', lighting: 'natural', ambience: 'airy' },
  'Post-Impressionism': { wall_color: '#D4C5A9', floor: 'stone', lighting: 'warm', ambience: 'contemplative' },
  'Ukiyo-e': { wall_color: '#1A2634', floor: 'tatami', lighting: 'soft_paper', ambience: 'zen' },
  'Expressionism': { wall_color: '#1A1A2E', floor: 'concrete', lighting: 'spotlit', ambience: 'intense' },
  'Surrealism': { wall_color: '#0F0F1A', floor: 'black_mirror', lighting: 'neon', ambience: 'dreamlike' },
  'Art Nouveau': { wall_color: '#2D3B2D', floor: 'parquet', lighting: 'golden', ambience: 'opulent' },
  'Regionalism': { wall_color: '#C4B89D', floor: 'pine', lighting: 'midwestern', ambience: 'pastoral' },
  'Neoclassicism': { wall_color: '#E8DCC8', floor: 'marble', lighting: 'natural', ambience: 'classical' },
  'Realism': { wall_color: '#8B7D6B', floor: 'hardwood', lighting: 'natural', ambience: 'earthy' },
  'Rococo': { wall_color: '#F0E0D0', floor: 'parquet', lighting: 'warm', ambience: 'ornate' },
  'Gothic': { wall_color: '#2A1B1B', floor: 'stone', lighting: 'dim', ambience: 'medieval' },
  'Symbolism': { wall_color: '#1E1E3A', floor: 'dark_wood', lighting: 'moody', ambience: 'mystical' },
}

async function main() {
  console.log('Fetching all artworks...')
  const { data: artworks, error } = await supabase
    .from('artworks')
    .select('id, movement, origin')
  if (error) { console.error('Error:', error.message); process.exit(1) }
  console.log(`Processing ${artworks.length} artworks`)

  const counts = {}
  for (const a of artworks) {
    const m = cleanMovement(a.movement) || 'European Art'
    counts[m] = (counts[m] || 0) + 1
  }

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
  console.log('Top movements:', sorted.slice(0, 10).map(s => `${s[0]}: ${s[1]}`).join(', '))

  const rooms = []
  const movementRoom = {}
  let order = 0

  for (const pref of Object.keys(ROOM_STYLES)) {
    if (counts[pref]) {
      const id = order + 1
      rooms.push({ id, name: `The ${pref} Wing`, movement: pref, style: ROOM_STYLES[pref], sort_order: order++ })
      movementRoom[pref] = id
    }
  }

  const geo = [
    ['France', 'French Art', '#4A6B8A'], ['England', 'British Art', '#6B4A3A'],
    ['Italy', 'Italian Art', '#8A6B4A'], ['Netherlands', 'Dutch & Flemish Art', '#5A6B4A'],
    ['Germany', 'German Art', '#4A5A6B'], ['Spain', 'Spanish Art', '#6B4A5A'],
    ['America', 'American Art', '#5A4A6B'], ['Japan', 'Japanese Art', '#4A6B5A'],
    ['China', 'Chinese Art', '#6B5A4A'], ['India', 'Indian Art', '#8A5A3A'],
    ['Russia', 'Russian Art', '#3A4A5A'], ['Africa', 'African Art', '#5A3A2A'],
    ['Greece', 'Greek & Roman Art', '#A08060'], ['Islamic', 'Islamic Art', '#4A6B4A'],
    ['Korea', 'Korean Art', '#5A6B6A'], ['Oceania', 'Oceanic Art', '#3A6B5A'],
    ['Austria', 'Austrian Art', '#6B5A3A'], ['Switzerland', 'Swiss Art', '#5A5A5A'],
    ['Scandinavia', 'Scandinavian Art', '#4A6B7A'], ['Brazil', 'Latin American Art', '#6B4A3A'],
  ]

  for (const [key, label, color] of geo) {
    if (counts[key] && !movementRoom[key]) {
      const id = order + 1
      rooms.push({ id, name: label, movement: key, style: { wall_color: color, floor: 'hardwood', lighting: 'warm', ambience: 'curated' }, sort_order: order++ })
      movementRoom[key] = id
    }
  }

  if (counts['Painting and Sculpture of Europe']) {
    const id = order + 1
    rooms.push({ id, name: 'European Painting & Sculpture', movement: 'Painting and Sculpture of Europe', style: { wall_color: '#3A3A3A', floor: 'stone', lighting: 'warm', ambience: 'grand' }, sort_order: order++ })
    movementRoom['Painting and Sculpture of Europe'] = id
  }

  const otherId = order + 1
  rooms.push({ id: otherId, name: 'Global Art & Decorative Arts', movement: 'Other', style: { wall_color: '#2A2A2A', floor: 'concrete', lighting: 'mixed', ambience: 'eclectic' }, sort_order: order++ })
  movementRoom['Other'] = otherId

  await supabase.from('gallery_layout').delete().neq('id', 0)
  const { error: insErr } = await supabase.from('gallery_layout').insert(rooms.map(r => ({ ...r, artwork_ids: [] })))
  if (insErr) { console.error('Insert error:', insErr.message); process.exit(1) }
  console.log(`Created ${rooms.length} gallery rooms`)

  const { data: created } = await supabase.from('gallery_layout').select('*').order('sort_order')
  const roomByMovement = {}
  for (const r of created) roomByMovement[r.movement] = r.id

  let assigned = 0
  const BATCH = 500
  for (let i = 0; i < artworks.length; i += BATCH) {
    const batch = artworks.slice(i, i + BATCH)
    for (const art of batch) {
      const m = cleanMovement(art.movement) || 'European Art'
      let rid = roomByMovement[m]
      if (!rid) {
        for (const [key, id] of Object.entries(roomByMovement)) {
          if (key.length > 2 && (m.includes(key) || key.includes(m))) { rid = id; break }
        }
      }
      if (!rid) {
        const origin = (art.origin || '').toLowerCase()
        if (origin.includes('united states') || origin.includes('america')) rid = roomByMovement['America']
        else if (origin.includes('france') || m.includes('France')) rid = roomByMovement['France']
        else if (origin.includes('japan')) rid = roomByMovement['Japan']
        else if (origin.includes('china')) rid = roomByMovement['China']
        else if (origin.includes('italy')) rid = roomByMovement['Italy']
        else if (origin.includes('germany')) rid = roomByMovement['Germany']
        else if (origin.includes('netherlands') || origin.includes('flanders') || origin.includes('dutch')) rid = roomByMovement['Netherlands']
        else if (origin.includes('spain')) rid = roomByMovement['Spain']
        else if (origin.includes('england') || origin.includes('britain') || origin.includes('scotland') || origin.includes('london')) rid = roomByMovement['England']
        else if (origin.includes('india')) rid = roomByMovement['India']
        else if (origin.includes('russia')) rid = roomByMovement['Russia']
        else if (origin.includes('greece') || origin.includes('roman')) rid = roomByMovement['Greece']
        else if (origin.includes('korea')) rid = roomByMovement['Korea']
        else if (origin.includes('africa') || origin.includes('egypt')) rid = roomByMovement['Africa']
        else if (origin.includes('islam') || origin.includes('ottoman') || origin.includes('persia') || origin.includes('mughal')) rid = roomByMovement['Islamic']
        else if (origin.includes('oceania') || origin.includes('pacific')) rid = roomByMovement['Oceania']
        else if (origin.includes('austria')) rid = roomByMovement['Austria']
        else if (origin.includes('switzerland')) rid = roomByMovement['Switzerland']
        else if (origin.includes('scandinavia') || origin.includes('sweden') || origin.includes('norway') || origin.includes('denmark')) rid = roomByMovement['Scandinavia']
        else if (origin.includes('brazil') || origin.includes('mexico') || origin.includes('argentina')) rid = roomByMovement['Brazil']
        else rid = roomByMovement['Other']
      }
      art._roomId = rid || roomByMovement['Other']
    }

    const { error: upErr } = await supabase.rpc('batch_update_room', { updates: batch.map(a => ({ id: a.id, room_id: a._roomId })) })
    if (upErr) {
      for (const art of batch) {
        const { error: e2 } = await supabase.from('artworks').update({ room_id: art._roomId }).eq('id', art.id)
        if (!e2) assigned++
      }
    } else {
      assigned += batch.length
    }
    console.log(`  Processed ${Math.min(i + BATCH, artworks.length)}/${artworks.length} (${assigned} assigned)`)
  }

  for (const room of created) {
    const { data: arts } = await supabase.from('artworks').select('id').eq('room_id', room.id)
    if (arts) {
      await supabase.from('gallery_layout').update({ artwork_ids: arts.map(a => a.id) }).eq('id', room.id)
    }
  }

  console.log(`\nDone! Assigned ${assigned} artworks to ${created.length} rooms`)
}

main().catch(console.error)
