import { createClient } from '@supabase/supabase-js'
import type { Place } from './types'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY // public by design; the database rules do the protecting

// null until the database is set up, so the site works without it
export const db = url && key ? createClient(url, key) : null

export type Correction = {
  place_id: string; hours: string | null; address: string | null
  phone: string | null; website: string | null; closed: boolean | null
}

export async function getCorrections(placeId?: string): Promise<Correction[]> {
  if (!db) return []
  let query = db.from('corrections').select('*')
  if (placeId) query = query.eq('place_id', placeId)
  const { data } = await query
  return data ?? []
}

export function applyCorrections(places: Place[], list: Correction[]): Place[] {
  const byId = new Map(list.map((c) => [c.place_id, c]))
  return places.map((p) => {
    const c = byId.get(p.id)
    if (!c) return p
    return {
      ...p, hours: c.hours ?? p.hours, address: c.address ?? p.address,
      phone: c.phone ?? p.phone, website: c.website ?? p.website, closed: c.closed ?? p.closed,
    }
  })
}
