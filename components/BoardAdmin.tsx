'use client'
import { useCallback, useEffect, useState } from 'react'
import { db } from '../lib/db'
import type { Message, Post } from '../lib/board'
import PostSummary from './PostSummary'
import LongText from './LongText'

type Flag = { id: number; post_id: number; message_id: number | null; reason: string }

export default function BoardAdmin() {
  const [posts, setPosts] = useState<Post[]>([])
  const [flags, setFlags] = useState<Flag[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [note, setNote] = useState('')

  const load = useCallback(async () => {
    const [p, f, m] = await Promise.all([
      db!.from('posts').select('*').order('created_at'),
      db!.from('flags').select('*').eq('handled', false).order('created_at'),
      db!.from('messages').select('*'),
    ])
    setPosts(p.data ?? [])
    setFlags(f.data ?? [])
    setMessages(m.data ?? [])
  }, [])
  useEffect(() => { load() }, [load])

  async function decide(id: number, status: 'approved' | 'rejected') {
    const expires_at = new Date(Date.now() + 30 * 864e5).toISOString()
    const { error } = await db!.from('posts').update(status === 'approved' ? { status, expires_at } : { status }).eq('id', id)
    setNote(error ? error.message : status === 'approved' ? 'Post is now live.' : 'Post rejected.')
    load()
  }
  async function handled(id: number) {
    const { error } = await db!.from('flags').update({ handled: true }).eq('id', id)
    if (error) setNote(error.message)
    load()
  }

  const waiting = posts.filter((p) => p.status === 'pending')
  return (
    <>
      <h2>Flatmate posts to check</h2>
      <p role="status">{note}</p>
      {!waiting.length && <p>Nothing waiting.</p>}
      {waiting.map((p) => (
        <div key={p.id} className="card post">
          <PostSummary p={p} />
          {p.kind !== 'looking' && p.reg_number && <span className="small">Check the number on the <a href="https://www.landlordregistrationscotland.gov.uk">Landlord Register</a> before approving.</span>}
          <div className="actions"><button onClick={() => decide(p.id, 'approved')}>Approve</button><button onClick={() => decide(p.id, 'rejected')}>Reject</button></div>
        </div>
      ))}
      {!!flags.length && <h2>Reported posts and messages</h2>}
      {flags.map((f) => {
        const p = posts.find((x) => x.id === f.post_id)
        return (
          <div key={f.id} className="card post">
            {p && <PostSummary p={p} />}
            {f.message_id && <blockquote><LongText text={messages.find((m) => m.id === f.message_id)?.body ?? ''} /><span className="small">{messages.find((m) => m.id === f.message_id)?.sender_email}</span></blockquote>}
            <span>Reason: {f.reason}</span>
            <div className="actions"><button onClick={() => decide(f.post_id, 'rejected')}>Take post down</button><button onClick={() => handled(f.id)}>Mark dealt with</button></div>
          </div>
        )
      })}
    </>
  )
}
