const { createClient } = require('@supabase/supabase-js')
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey)

function cleanMovement(m) {
  if (!m || m === 'Unknown') return null
  if (m.startsWith('[')) {
    try {
      const arr = JSON.parse(m)
      return arr[0] || null
    } catch { return m.replace(/[\[\]"]/g, '').split(',')[0].trim() }
  }
  return m.replace(/^"|"$/g, '').trim()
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
  'American Realism': { wall_color: '#2B2B2B', floor: 'concrete', lighting: 'diner_fluorescent', ambience: 'noir' },
  'Neoclassicism': { wall_color: '#E8DCC8', floor: 'marble', lighting: 'natural', ambience: 'classical' },
  'Realism': { wall_color: '#8B7D6B', floor: 'hardwood', lighting: 'natural', ambience: 'earthy' },
  'Rococo': { wall_color: '#F0E0D0', floor: 'parquet', lighting: 'warm', ambience: 'ornate' },
  'Gothic': { wall_color: '#2A1B1B', floor: 'stone', lighting: 'dim', ambience: 'medieval' },
  'Symbolism': { wall_color: '#1E1E3A', floor: 'dark_wood', lighting: 'moody', ambience: 'mystical' },
}

async function generateGallery() {
  console.log('Fetching all artworks...')
  const { data: artworks, error } = await supabase
    .from('artworks')
    .select('id, source_id, movement, origin, source_api')

  if (error) { console.error('Error fetching:', error.message); process.exit(1) }

  console.log(`Processing ${artworks.length} artworks...`)

  const movementCounts = {}
  for (const art of artworks) {
    const m = cleanMovement(art.movement) || 'European Art'
    movementCounts[m] = (movementCounts[m] || 0) + 1
  }

  const sorted = Object.entries(movementCounts)
    .map(([k, v]) => ({ movement: k, count: v }))
    .sort((a, b) => b.count - a.count)

  console.log('Top movements:')
  sorted.slice(0, 20).forEach(s => console.log(`  ${s.movement}: ${s.count}`))

  const movementRoomMap = {}
  const rooms = []
  let sortOrder = 0

  const preferred = Object.keys(ROOM_STYLES)
  for (const pref of preferred) {
    if (movementCounts[pref]) {
      rooms.push({
        name: `The ${pref} Wing`,
        movement: pref,
        style: ROOM_STYLES[pref],
        sort_order: sortOrder++,
      })
      movementRoomMap[pref] = rooms.length - 1
    }
  }

  const extraGroups = [
    { name: 'France', label: 'French Art' },
    { name: 'England', label: 'British Art' },
    { name: 'Italy', label: 'Italian Art' },
    { name: 'Netherlands', label: 'Dutch & Flemish Art' },
    { name: 'Germany', label: 'German Art' },
    { name: 'Spain', label: 'Spanish Art' },
    { name: 'America', label: 'American Art' },
    { name: 'Japan', label: 'Japanese Art' },
    { name: 'China', label: 'Chinese Art' },
    { name: 'India', label: 'Indian Art' },
    { name: 'Russia', label: 'Russian Art' },
    { name: 'Africa', label: 'African Art' },
    { name: 'Oceania', label: 'Oceanic Art' },
    { name: 'Islamic', label: 'Islamic Art' },
    { name: 'Greece', label: 'Greek & Roman Art' },
    { name: 'Korea', label: 'Korean Art' },
  ]

  for (const group of extraGroups) {
    if (movementCounts[group.name] && !movementRoomMap[group.name]) {
      rooms.push({
        name: group.label,
        movement: group.name,
        style: { wall_color: '#4A4A4A', floor: 'hardwood', lighting: 'warm', ambience: 'curated' },
        sort_order: sortOrder++,
      })
      movementRoomMap[group.name] = rooms.length - 1
    }
  }

  rooms.push({
    name: 'European Painting & Sculpture',
    movement: 'Painting and Sculpture of Europe',
    style: { wall_color: '#3A3A3A', floor: 'stone', lighting: 'warm', ambience: 'grand' },
    sort_order: sortOrder++,
  })

  const otherCount = sorted.filter(s => !movementRoomMap[s.movement]).reduce((a, s) => a + s.count, 0)
  rooms.push({
    name: 'Global Art & Decorative Arts',
    movement: 'Other',
    style: { wall_color: '#2A2A2A', floor: 'concrete', lighting: 'mixed', ambience: 'eclectic' },
    sort_order: sortOrder++,
  })

  await supabase.from('gallery_layout').delete().neq('id', 0)
  const { error: insertError } = await supabase.from('gallery_layout').insert(rooms)
  if (insertError) { console.error('Error inserting rooms:', insertError.message); process.exit(1) }

  const { data: createdRooms } = await supabase.from('gallery_layout').select('*').order('sort_order')
  console.log(`Created ${createdRooms.length} gallery rooms`)

  const roomLookup = {}
  for (const room of createdRooms) {
    const movementKey = room.movement
    roomLookup[movementKey] = room.id
  }

  let assigned = 0
  for (const art of artworks) {
    const m = cleanMovement(art.movement)
    let roomId = null

    if (m && roomLookup[m]) {
      roomId = roomLookup[m]
    } else if (m) {
      for (const [key, id] of Object.entries(roomLookup)) {
        if (m.includes(key) || key.includes(m)) {
          roomId = id
          break
        }
      }
    }

    if (!roomId) {
      if (art.origin === 'United States' || m?.includes('America')) roomId = roomLookup['America'] || roomLookup['Other']
      else if (m?.includes('France') || m?.includes('Paris')) roomId = roomLookup['France'] || roomLookup['Other']
      else if (m?.includes('Japan')) roomId = roomLookup['Japan'] || roomLookup['Other']
      else if (m?.includes('China')) roomId = roomLookup['China'] || roomLookup['Other']
      else if (m?.includes('Italy')) roomId = roomLookup['Italy'] || roomLookup['Other']
      else if (m?.includes('Germany')) roomId = roomLookup['Germany'] || roomLookup['Other']
      else if (m?.includes('Netherlands') || m?.includes('Flanders') || m?.includes('Dutch')) roomId = roomLookup['Netherlands'] || roomLookup['Other']
      else if (m?.includes('Spain')) roomId = roomLookup['Spain'] || roomLookup['Other']
      else if (m?.includes('England') || m?.includes('Britain') || m?.includes('Scotland') || m?.includes('British') || m?.includes('London')) roomId = roomLookup['England'] || roomLookup['Other']
      else if (m?.includes('India')) roomId = roomLookup['India'] || roomLookup['Other']
      else if (m?.includes('Russia')) roomId = roomLookup['Russia'] || roomLookup['Other']
      else if (m?.includes('Greece') || m?.includes('Roman')) roomId = roomLookup['Greece'] || roomLookup['Other']
      else if (m?.includes('Korea')) roomId = roomLookup['Korea'] || roomLookup['Other']
      else if (m?.includes('Africa') || m?.includes('Egypt')) roomId = roomLookup['Africa'] || roomLookup['Other']
      else if (m?.includes('Islamic') || m?.includes('Ottoman') || m?.includes('Persian') || m?.includes('Mughal')) roomId = roomLookup['Islamic'] || roomLookup['Other']
      else if (m?.includes('Oceania') || m?.includes('Pacific')) roomId = roomLookup['Oceania'] || roomLookup['Other']
      else roomId = roomLookup['Other']
    }

    if (roomId) {
      const { error: updateError } = await supabase
        .from('artworks')
        .update({ room_id: roomId })
        .eq('id', art.id)

      if (!updateError) assigned++
    }
  }

  for (const room of createdRooms) {
    const { data: arts } = await supabase
      .from('artworks')
      .select('id')
      .eq('room_id', room.id)

    if (arts) {
      const ids = arts.map(a => a.id)
      await supabase
        .from('gallery_layout')
        .update({ artwork_ids: ids })
        .eq('id', room.id)
    }
  }

  console.log(`Assigned ${assigned} artworks to rooms`)
  console.log('Gallery generation complete!')
}

generateGallery().catch(console.error)
