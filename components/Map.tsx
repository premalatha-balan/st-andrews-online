'use client'
import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'
import type { Place } from '../lib/types'

export default function Map({ places, zoom = 15 }: { places: Place[]; zoom?: number }) {
  const el = useRef<HTMLDivElement>(null)
  const state = useRef<any>(null)
  useEffect(() => {
    let gone = false
    import('leaflet').then((mod) => {
      const L = (mod as any).default ?? mod
      if (gone || !el.current) return
      if (!state.current) {
        const map = L.map(el.current).setView([56.3398, -2.7967], zoom)
        map.attributionControl.setPrefix(false)
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          maxZoom: 19, attribution: '&copy; OpenStreetMap contributors',
        }).addTo(map)
        state.current = { map, layer: L.layerGroup().addTo(map) }
      }
      const { map, layer } = state.current
      layer.clearLayers()
      for (const p of places) {
        const a = document.createElement('a')
        a.href = `/place/${p.slug}/`
        a.textContent = p.name
        L.circleMarker([p.lat, p.lon], { radius: 7, color: '#fff', weight: 2, fillColor: '#8a1538', fillOpacity: 1 })
          .bindPopup(a).addTo(layer)
      }
      if (places.length === 1) map.setView([places[0].lat, places[0].lon], 17)
      else if (places.length && places.length < 60) map.fitBounds(places.map((p) => [p.lat, p.lon]), { padding: [30, 30], maxZoom: 17 })
      else map.setView([56.3398, -2.7967], zoom)
    })
    return () => { gone = true }
  }, [places, zoom])
  useEffect(() => () => { state.current?.map.remove(); state.current = null }, [])
  return <div ref={el} className="map" />
}
