'use client'
import { useState } from 'react'
import { db } from '../lib/db'

const KINDS = { hours: 'Opening hours', address: 'Address', phone: 'Phone number', website: 'Website', closed: 'It has closed', other: 'Something else' }

export default function ReportForm({ placeId, placeName }: { placeId: string; placeName: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  if (!db) return null

  async function send(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (f.get('url')) return setState('sent') // hidden field only bots fill in
    setState('sending')
    const { error } = await db!.from('reports').insert({
      place_id: placeId, place_name: placeName, kind: f.get('kind'), message: String(f.get('message')).trim(),
    })
    setState(error ? 'failed' : 'sent')
  }

  if (state === 'sent') return <p role="status">Thank you. We will check it and update the site.</p>
  return (
    <details className="report">
      <summary>Report a mistake</summary>
      <form onSubmit={send}>
        <label>What is wrong?
          <select name="kind">{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </label>
        <label>What should it say?
          <textarea name="message" required maxLength={500} rows={3} />
        </label>
        <p className="small">Please do not include personal details.</p>
        <input name="url" tabIndex={-1} autoComplete="off" className="trap" aria-hidden />
        <button disabled={state === 'sending'}>Send</button>
        {state === 'failed' && <p role="alert">That did not send. Please try again.</p>}
      </form>
    </details>
  )
}
