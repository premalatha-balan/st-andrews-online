'use client'
import { useEffect, useMemo, useState } from 'react'
import Map from './Map'
import OpenBadge from './OpenBadge'
import ReportForm from './ReportForm'
import { applyCorrections, getCorrections } from '../lib/db'
import { readable } from '../lib/open'
import { CATEGORIES, type Place } from '../lib/types'

export default function PlaceDetails({ place }: { place: Place }) {
  const [p, setPlace] = useState(place)
  useEffect(() => { getCorrections(place.id).then((c) => setPlace(applyCorrections([place], c)[0])) }, [place])
  const mapPlaces = useMemo(() => [place], [place])
  const at = `${p.lat},${p.lon}`
  const query = encodeURIComponent(`${p.name}, ${p.address || ''} St Andrews`)
  const type = { n: 'node', w: 'way', r: 'relation' }[p.id[0] as 'n' | 'w' | 'r']
  const site = /^https?:\/\/\S+$/.test(p.website) ? p.website : ''
  return (
    <>
      <div className="pic big" aria-hidden>{CATEGORIES.find((c) => c[0] === p.category)![2]}</div>
      <p className="lead">{p.label}{' '}
        {p.closed ? <span className="badge shut">Permanently closed</span> : <OpenBadge hours={p.hours} lat={p.lat} lon={p.lon} />}
      </p>
      <dl>
        <dt>Address</dt><dd>{p.address ? `${p.address}, St Andrews` : 'See the map'}</dd>
        <dt>Opening hours</dt><dd>{p.hours ? readable(p.hours).split('; ').map((h) => <div key={h}>{h}</div>) : 'Not confirmed yet'}</dd>
        {p.phone && <><dt>Phone</dt><dd><a href={`tel:${p.phone.replace(/\s/g, '')}`}>{p.phone}</a></dd></>}
        {site && <><dt>Website</dt><dd><a href={site}>{site.split('/')[2].replace('www.', '')}</a></dd></>}
      </dl>
      <div className="actions">
        <a href={`https://www.google.com/maps/dir/?api=1&destination=${at}&travelmode=walking`}>Walking directions</a>
        <a href={`https://www.google.com/maps/search/?api=1&query=${query}`}>Open in Google Maps</a>
        <a href={`https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${at}`}>Street View</a>
      </div>
      <Map places={mapPlaces} />
      <ReportForm placeId={p.id} placeName={p.name} />
      <p className="small">
        <a href={`https://www.openstreetmap.org/${type}/${p.id.slice(1)}`}>Source record</a>
        {!process.env.NEXT_PUBLIC_SUPABASE_URL && <> · <a href={`https://www.openstreetmap.org/note/new#map=19/${p.lat}/${p.lon}`}>Report a mistake</a></>}
      </p>
    </>
  )
}
