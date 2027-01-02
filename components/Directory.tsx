'use client'
import { useEffect, useMemo, useState } from 'react'
import Map from './Map'
import { CATEGORIES, type Place } from '../lib/types'
import { isOpen, isOpenAt, readable, type When } from '../lib/open'
import WhenPanel from './WhenPanel'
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
  const [when, setWhen] = useState<When | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const p = new URLSearchParams(location.search)
    setQ(p.get('q') ?? ''); setCat(p.get('c') ?? ''); setOpenNow(p.get('open') === '1')
    if (p.get('day') && p.get('from')) setWhen({ day: Number(p.get('day')), from: p.get('from')!, to: p.get('to') ?? '' })
    setReady(true)
  }, [])
  useEffect(() => {
    if (!ready) return
    const p = new URLSearchParams()
    if (q) p.set('q', q)
    if (cat) p.set('c', cat)
    if (openNow) p.set('open', '1')
    if (when) { p.set('day', String(when.day)); p.set('from', when.from); if (when.to) p.set('to', when.to) }
    history.replaceState(null, '', p.toString() ? `?${p}` : location.pathname)
  }, [q, cat, openNow, when, ready])

  // everything that matches the search and "open now", before picking a category
  const matches = useMemo(() => {
    const words = plain(q).split(/\s+/).filter(Boolean)
    return places.filter((p) => {
      const catName = CATEGORIES.find((c) => c[0] === p.category)![1]
      const text = plain(`${p.name} ${p.label} ${catName} ${p.address}`)
      return words.every((w) => [w, ...(ALIASES[w]?.split(' ') ?? [])].some((v) => text.includes(v)))
        && (!openNow || isOpen(p.hours, p.lat, p.lon) === true)
        && (!when || isOpenAt(p.hours, p.lat, p.lon, when))
    })
  }, [places, q, openNow, when])
  const timed = openNow || !!when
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
      <label className="toggle">
        <input type="checkbox" checked={openNow} onChange={(e) => { setOpenNow(e.target.checked); if (e.target.checked) setWhen(null) }} /> Open now (UK time)
      </label>
      <div className="chips">
        {CATEGORIES.map(([key, name, icon]) => {
          const n = openCounts[key] ?? 0
          return (
            <button key={key} aria-pressed={cat === key} onClick={() => setCat(cat === key ? '' : key)}
              className={timed && n ? 'has-open' : undefined} disabled={timed && !n && cat !== key}>
              <span aria-hidden>{icon}</span> {name} ({n})
            </button>
          )
        })}
      </div>
      <p className="count" aria-live="polite">
        {shown.length} {shown.length === 1 ? 'place' : 'places'}
        {timed && '. Places without confirmed hours are hidden.'}
      </p>
      <div className="split">
        <ul className="list">
          {shown.map((p) => (
            <li key={p.id}>
              <a href={`/place/${p.slug}/`}>
                <i className="pic" aria-hidden>{CATEGORIES.find((c) => c[0] === p.category)![2]}</i>
                <strong>{p.name}</strong>
                <span>{p.label}{p.address && ` · ${p.address}`}</span>
                <span className="hours">{p.hours ? readable(p.hours) : 'Opening hours not confirmed'}</span>
              </a>
            </li>
          ))}
          {!shown.length && <li className="none">Nothing matched. Try a different word or clear the filters.</li>}
        </ul>
        <Map places={shown} />
      </div>
      <WhenPanel when={when} onChange={(w) => { setWhen(w); if (w) setOpenNow(false) }} />
    </>
  )
}
