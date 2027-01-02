export const KINDS = { room: 'Room available', looking: 'Looking for a room', whole: 'Whole flat or house' } as const
export type Kind = keyof typeof KINDS
export type Post = {
  id: number; owner: string; kind: Kind; area: string; rent: number; available_from: string; bedrooms: number | null
  details: string; reg_number: string | null; photos?: string[]; epc: string | null; hmo: string | null
  status: 'pending' | 'approved' | 'rejected'; expires_at: string
}
export type Message = { id: number; post_id: number; sender: string; sender_email: string; body: string; created_at: string }
export const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

// An offer suits someone looking if the price is within budget and the dates are within two months.
export function suits(a: Post, b: Post): boolean {
  const [want, offer] = a.kind === 'looking' ? [a, b] : [b, a]
  if (want.kind !== 'looking' || offer.kind === 'looking') return false
  const each = offer.kind === 'whole' ? offer.rent / (offer.bedrooms || 1) : offer.rent
  const days = Math.abs(Date.parse(offer.available_from) - Date.parse(want.available_from)) / 864e5
  return each <= want.rent && days <= 60
}
