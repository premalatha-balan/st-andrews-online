'use client'
import { useCallback, useEffect, useState } from 'react'
import OpeningHours from 'opening_hours'
import { db } from '../lib/db'
import BoardAdmin from './BoardAdmin'

type Report = { id: number; place_id: string; place_name: string; kind: string; message: string; created_at: string }

export default function Admin() {
  const [email, setEmail] = useState<string | null>(null)
  const [reports, setReports] = useState<Report[]>([])
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    const { data, error } = await db!.from('reports').select('*').eq('status', 'pending').order('created_at')
    if (error) setNote(error.message)
    setReports(data ?? [])
  }, [])

  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_e, session) => {
      setEmail(session?.user.email ?? null)
      if (session) setTimeout(load, 0)
    })
    return () => data.subscription.unsubscribe()
  }, [load])

  if (!db) return <p>The database is not set up yet.</p>

  async function signIn(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const { error } = await db!.auth.signInWithOtp({
      email: String(new FormData(e.currentTarget).get('email')),
      options: { emailRedirectTo: `${location.origin}/admin/` },
    })
    setNote(error ? error.message : 'Check your email for the sign-in link.')
  }

  async function finish(r: Report, status: 'approved' | 'rejected') {
    const { error } = await db!.from('reports').update({ status }).eq('id', r.id)
    if (error) return setNote(error.message)
    setNote(status === 'approved' ? `Updated. ${r.place_name} is now correct on the site.` : 'Rejected.')
    load()
  }

  async function approve(e: React.FormEvent<HTMLFormElement>, r: Report) {
    e.preventDefault()
    const value = String(new FormData(e.currentTarget).get('value') ?? '').trim()
    if (r.kind === 'hours') {
      try { new OpeningHours(value) } catch { return setNote('Write hours like: Mo-Sa 09:00-17:00; Su 12:00-16:00') }
    }
    if (r.kind === 'website' && !/^https?:\/\/\S+$/.test(value)) return setNote('The website must start with https://')
    if (r.kind !== 'other') {
      const change = r.kind === 'closed' ? { closed: true } : { [r.kind]: value }
      const { error } = await db!.from('corrections').upsert({ place_id: r.place_id, ...change, updated_at: new Date().toISOString() })
      if (error) return setNote(error.message)
    }
    finish(r, 'approved')
  }

  if (!email) return (
    <article>
      <h1>Check reports</h1>
      <form onSubmit={signIn} className="report"><label>Your email<input type="email" name="email" required /></label><button>Email me a sign-in link</button></form>
      <p role="status">{note}</p>
    </article>
  )
  return (
    <article>
      <h1>Check reports</h1>
      <p className="small">Signed in as {email}. <button onClick={() => db!.auth.signOut()}>Sign out</button></p>
      <p role="status">{note}</p>
      {!reports.length && <p>Nothing waiting.</p>}
      {reports.map((r) => (
        <form key={r.id} className="report card" onSubmit={(e) => approve(e, r)}>
          <strong>{r.place_name}</strong>
          <span>{r.kind}: {r.message}</span>
          {!['closed', 'other'].includes(r.kind) && <label>New value to publish<input name="value" required defaultValue={r.message} /></label>}
          {r.kind === 'other' && <span className="small">Approving only marks this as dealt with.</span>}
          <div className="actions">
            <button>{r.kind === 'closed' ? 'Approve: mark closed' : 'Approve'}</button>
            <button type="button" onClick={() => finish(r, 'rejected')}>Reject</button>
          </div>
        </form>
      ))}
      <BoardAdmin />
    </article>
  )
}
