'use client'
import { useEffect, useMemo, useState } from 'react'
import Map from './Map'
import { CATEGORIES, type Place } from '../lib/types'
import { isOpen } from '../lib/open'
import { applyCorrections, getCorrections } from '../lib/db'

const plain = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f'’]/g, '')
// words people type -> words in our listings
const ALIASES: Record<string, string> = {
  chemist: 'pharmacy', barber: 'hairdresser', haircut: 'hairdresser', secondhand: 'charity',
  groceries: 'supermarket convenience', glasses: 'optician', gp: 'doctor', cash: 'bank',
  parcel: 'post', printing: 'print', sim: 'mobile phones',
}

export default function Directory({ places: listed }: { places: Place[] }) {
  const [places, setPlaces] = useState(listed)
  useEffect(() => {
    getCorrections().then((c) => setPlaces(applyCorrections(listed, c).filter((p) => !p.closed)))
  }, [listed])
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('')
  const [openNow, setOpenNow] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const p = new URLSearchParams(location.search)
    setQ(p.get('q') ?? ''); setCat(p.get('c') ?? ''); setOpenNow(p.get('open') === '1'); setReady(true)
  }, [])
  useEffect(() => {
    if (!ready) return
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (cat) p.set('c', cat)
    if (openNow) p.set('open', '1')
    history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname)
  }, [q, cat, openNow, ready])

  // everything that matches the search and "open now", before picking a category
  const matches = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean)
    return places.filter((p) => {
      const catName = CATEGORIES.find((c) => c[0] === p.category)![1]
      const text = plain(`${p.name} ${p.label} ${catName} ${p.address}`)
      return words.every((w) => [w, ...(ALIASES[w]?.split(' ') ?? [])].some((v) => text.includes(v)))
        && (!openNow || isOpen(p.hours, p.lat, p.lon) === true)
    })
  }, [places, q, openNow])
  const shown = useMemo(() => matches.filter((p) => !cat || p.category === cat), [matches, cat])
  const openCounts = useMemo(() => {
    const n: Record<string, number> = {}
    for (const p of matches) n[p.category] = (n[p.category] ?? 0) + 1
    return n
  }, [matches])

  return (
    <>
      <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)}
        placeholder="Try pharmacy, barber, lamp, Market Street" aria-label="Search shops and services" />
      <div className="chips">
        {CATEGORIES.map(([key, name, icon]) => {
          const n = openCounts[key] ?? 0
          return (
            <button key={key} aria-pressed={cat === key} onClick={() => setCat(cat === key ? '' : key)}
              className={openNow && n ? 'has-open' : undefined} disabled={openNow && !n && cat !== key}>
              <span aria-hidden>{icon}</span> {name} ({n})
            </button>
          )
        })}
      </div>
      <label className="toggle">
        <input type="checkbox" checked={openNow} onChange={(e) => setOpenNow(e.target.checked)} /> Open now (UK time)
      </label>
      <p className="count" aria-live="polite">
        {shown.length} {shown.length === 1 ? 'place' : 'places'}
        {openNow && '. Places without confirmed hours are hidden.'}
      </p>
      <div className="split">
        <ul className="list">
          {shown.map((p) => (
            <li key={p.id}>
              <a href={`/place/${p.slug}/`}>
                <strong>{p.name}</strong>
                <span>{p.label}{p.address && ` · ${p.address}`}</span>
              </a>
            </li>
          ))}
          {!shown.length && <li className="none">Nothing matched. Try a different word or clear the filters.</li>}
        </ul>
        <Map places={shown} />
      </div>
    </>
  )
}
