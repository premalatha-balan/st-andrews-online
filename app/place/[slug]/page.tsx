import type { Metadata } from 'next'
import { getPlaces } from '../../../lib/places'
import Map from '../../../components/Map'
import OpenBadge from '../../../components/OpenBadge'

type Props = { params: Promise<{ slug: string }> }
export const generateStaticParams = () => getPlaces().map((p) => ({ slug: p.slug }))
const find = async (params: Props['params']) => {
  const { slug } = await params
  return getPlaces().find((p) => p.slug === slug)!
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params)
  return { title: `${p.name}, ${p.label}`, description: `${p.label} in St Andrews. ${p.address}` }
}

export default async function PlacePage({ params }: Props) {
  const p = await find(params)
  const at = `${p.lat},${p.lon}`
  const query = encodeURIComponent(`${p.name}, ${p.address || ''} St Andrews`)
  const type = { n: 'node', w: 'way', r: 'relation' }[p.id[0] as 'n' | 'w' | 'r']
  const site = /^https?:\/\//.test(p.website) ? p.website : ''
  return (
    <article>
      <a href="/">← All places</a>
      <h1>{p.name}</h1>
      <p className="lead">{p.label} <OpenBadge hours={p.hours} lat={p.lat} lon={p.lon} /></p>
      <dl>
        <dt>Address</dt><dd>{p.address ? `${p.address}, St Andrews` : 'See the map'}</dd>
        <dt>Opening hours</dt><dd>{p.hours ? p.hours.split('; ').map((h) => <div key={h}>{h}</div>) : 'Not confirmed yet'}</dd>
        {p.phone && <><dt>Phone</dt><dd><a href={`tel:${p.phone.replace(/\s/g, '')}`}>{p.phone}</a></dd></>}
        {site && <><dt>Website</dt><dd><a href={site}>{new URL(site).hostname.replace('www.', '')}</a></dd></>}
      </dl>
      <div className="actions">
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${at}&travelmode=walking`}>Walking directions</a>
        <a href={`https://www.google.com/maps/search/?api=1&query=${query}`}>Open in Google Maps</a>
        <a href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at}`}>Street View</a>
      </div>
      <Map places={[p]} />
      <p className="small">
        Not yet checked in person. <a href={`https://www.openstreetmap.org/${type}/${p.id.slice(1)}`}>Source record</a> ·{' '}
        <a href={`https://www.openstreetmap.org/note/new#map=19/${p.lat}/${p.lon}`}>Report a mistake</a>
      </p>
    </article>
  )
}
