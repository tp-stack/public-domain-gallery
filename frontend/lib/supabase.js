import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY

export const supabase = createClient(supabaseUrl, supabaseKey)

export function formatArtwork(art) {
  return {
    ...art,
    image_url: art.image_url_hd || art.image_url_3d,
    tags: art.tags || [],
    highlight: !!art.highlight,
  }
}
