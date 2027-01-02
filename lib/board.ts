export const KINDS = { room: 'Room available', looking: 'Looking for a room', whole: 'Whole flat or house' } as const
export type Kind = keyof typeof KINDS
export type Post = {
  id: number; owner: string; kind: Kind; area: string; rent: number; available_from: string; bedrooms: number | null
  details: string; reg_number: string | null; photos?: string[]; epc: string | null; hmo: string | null
  status: 'pending' | 'approved' | 'rejected'; expires_at: string
}
export type Message = { id: number; post_id: number; sender: string; sender_email: string; body: string; created_at: string }
export const day = (d: string) => new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
