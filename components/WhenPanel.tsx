'use client'
import { useState } from 'react'
import type { When } from '../lib/open'

const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']] as const

// Floating box: which places are open on a chosen day and time.
export default function WhenPanel({ when, onChange }: { when: When | null; onChange: (w: When | null) => void }) {
  const [open, setOpen] = useState(false)
  const now: When = when ?? { day: 1, from: '09:00', to: '' }
  const set = (change: Partial<When>) => { const w = { ...now, ...change }; if (w.from) onChange(w) }
  const label = when ? `${DAYS.find((d) => d[0] === when.day)![1].slice(0, 3)} ${when.from}${when.to ? `–${when.to}` : ''}` : 'Open at…'
  return (
    <div className="when">
      {open && (
        <div className="when-box" role="group" aria-label="Open at a chosen time">
          <label>Day<select value={now.day} onChange={(e) => set({ day: Number(e.target.value) })}>{DAYS.map(([n, d]) => <option key={n} value={n}>{d}</option>)}</select></label>
          <label>From<input type="time" value={now.from} onChange={(e) => set({ from: e.target.value })} /></label>
          <label>To (optional)<input type="time" value={now.to} onChange={(e) => set({ to: e.target.value })} /></label>
          <div className="actions">
            <button type="button" onClick={() => { onChange(now); setOpen(false) }}>Show</button>
            <button type="button" onClick={() => { onChange(null); setOpen(false) }}>Any time</button>
          </div>
        </div>
      )}
      <button type="button" className="when-button" aria-expanded={open} onClick={() => setOpen(!open)}>🕒 {label}</button>
    </div>
  )
}
