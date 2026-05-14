const { createClient } = require('@supabase/supabase-js')
const fs = require('fs')
const path = require('path')

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseServiceKey)

async function seed() {
  const dataPath = path.join(__dirname, '../data/artworks.json')
  if (!fs.existsSync(dataPath)) {
    console.error('data/artworks.json not found. Run the agent pipeline first.')
    process.exit(1)
  }

  const data = JSON.parse(fs.readFileSync(dataPath, 'utf-8'))

  console.log(`Found ${data.artworks.length} artworks and ${data.gallery.layout.length} gallery rooms`)

  const { error: clearError } = await supabase
    .from('artworks')
    .delete()
    .neq('id', '__nonexistent__')
  if (clearError) console.error('Error clearing artworks:', clearError.message)

  const roomMap = {}
  for (const room of data.gallery.layout) {
    for (const artId of room.artwork_ids) {
      roomMap[artId] = room.id
    }
  }

  const artworks = data.artworks.map((art) => ({
    id: art.id,
    title: art.title,
    artist: art.artist,
    year: art.year,
    movement: art.movement,
    origin: art.origin,
    medium: art.medium,
    museum: art.museum,
    image_url: art.image_url,
    dimensions: art.dimensions || null,
    description: art.description || null,
    description_long: art.description_long || null,
    audio_narration: art.audio_narration || null,
    tags: JSON.stringify(art.tags || []),
    highlight: !!art.highlight,
    room_id: roomMap[art.id] || null,
    source_api: art.source_api || null,
  }))

  const { error: insertError } = await supabase.from('artworks').upsert(artworks)
  if (insertError) {
    console.error('Error inserting artworks:', insertError.message)
    process.exit(1)
  }
  console.log(`Seeded ${artworks.length} artworks`)

  const layoutRows = data.gallery.layout.map((room, i) => ({
    id: room.id,
    name: room.name,
    movement: room.movement,
    artwork_ids: room.artwork_ids,
    style: room.style,
    position: room.position,
    sort_order: i,
  }))

  const { error: clearLayoutError } = await supabase
    .from('gallery_layout')
    .delete()
    .neq('id', '__nonexistent__')
  if (clearLayoutError) console.error('Error clearing gallery:', clearLayoutError.message)

  const { error: layoutError } = await supabase.from('gallery_layout').upsert(layoutRows)
  if (layoutError) {
    console.error('Error inserting gallery layout:', layoutError.message)
    process.exit(1)
  }
  console.log(`Seeded ${layoutRows.length} gallery rooms`)

  const { count, error: countError } = await supabase
    .from('artworks')
    .select('*', { count: 'exact', head: true })
  if (!countError) {
    console.log(`Total artworks in database: ${count}`)
  }

  console.log('Seed complete!')
}

seed().catch(console.error)
