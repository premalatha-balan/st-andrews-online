import { KINDS, day, type Post } from '../lib/board'
import LongText from './LongText'
import Photos from './Photos'

const HMO = { yes: 'HMO licence: yes', no: 'HMO licence: no', unsure: 'HMO licence: not known' } as Record<string, string>

export default function PostSummary({ p }: { p: Post }) {
  return (
    <>
      <strong><span className={`tag ${p.kind}`}>{p.kind === 'looking' ? 'Wanted' : KINDS[p.kind] + (p.kind === 'whole' ? ' available' : '')}</span> {p.area}</strong>
      <span>£{p.rent} a month{p.kind === 'whole' ? ` for the whole property, ${p.bedrooms} bedrooms` : p.kind === 'looking' ? ' budget' : ' for the room'} · from {day(p.available_from)}</span>
      <LongText text={p.details} />
      <Photos paths={p.photos} />
      {p.kind !== 'looking' && <span className="small">Landlord registration: {p.reg_number ?? 'not given'} · EPC: {p.epc ?? 'not given'} · {p.hmo ? HMO[p.hmo] : 'HMO licence: not given'}</span>}
    </>
  )
}
