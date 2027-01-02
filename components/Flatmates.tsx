'use client'
import { useCallback, useEffect, useState } from 'react'
import { db } from '../lib/db'
import { KINDS, day, suits, type Kind, type Message, type Post } from '../lib/board'
import PostSummary from './PostSummary'
import LongText from './LongText'
import { discard } from '../lib/photos'
import PostForm from './PostForm'

const REGISTER = 'https://www.landlordregistrationscotland.gov.uk'

export default function Flatmates() {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [ready, setReady] = useState(false)
  const [google, setGoogle] = useState(false)
  const [allowed, setAllowed] = useState(false)
  const [posts, setPosts] = useState<Post[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [filter, setFilter] = useState<Kind | 'all'>('all')
  const [editing, setEditing] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [offline, setOffline] = useState(false)

  const load = useCallback(async () => {
    const fetchAll = () => Promise.all([
      db!.rpc('can_use_board'),
      db!.from('posts').select('*').order('created_at', { ascending: false }),
      db!.from('messages').select('*').order('created_at'),
    ])
    // Phones often drop a request just as they wake or switch apps, so try again before saying anything.
    let [can, p, m] = await fetchAll()
    if (can.error ?? p.error ?? m.error) {
      await new Promise((ok) => setTimeout(ok, 1500))
      ;[can, p, m] = await fetchAll()
    }
    const failed = Boolean(can.error ?? p.error ?? m.error)
    setOffline(failed)
    setReady(true)
    if (failed) return // keep whatever is already on screen
    setAllowed(can.data === true)
    setPosts(p.data ?? [])
    setMessages(m.data ?? [])
  }, [])

  useEffect(() => {
    if (!db) return
    // Show the Google button only once Google sign-in has been switched on.
    fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! } })
      .then((r) => r.json()).then((s) => setGoogle(Boolean(s.external?.google))).catch(() => {})
    const { data } = db.auth.onAuthStateChange((_e, session) => {
      setUser(session ? { id: session.user.id, email: session.user.email ?? '' } : null)
      if (session) setTimeout(load, 0)
    })
    return () => data.subscription.unsubscribe()
  }, [load])

  // Bring messages into view, since the forms can be far below them.
  useEffect(() => { if (note) document.querySelector('[role=status]')?.scrollIntoView({ block: 'nearest' }) }, [note])

  if (!db) return <p>The board is not set up yet.</p>
  const here = () => `${location.origin}/flatmates/`

  async function emailLink(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const email = String(new FormData(e.currentTarget).get('email'))
    const { error } = await db!.auth.signInWithOtp({ email, options: { emailRedirectTo: here() } })
    setNote(error ? error.message : 'Check your email for the sign-in link.')
  }

  function saved() {
    setEditing(null)
    setNote('Sent. Your post will appear once it has been checked.')
    load()
  }

  async function message(e: React.FormEvent<HTMLFormElement>, post: number) {
    e.preventDefault()
    const form = e.currentTarget
    const { error } = await db!.from('messages').insert({ post_id: post, body: String(new FormData(form).get('body')).trim() })
    if (error) return setNote(`That message did not send. (${error.message})`)
    form.reset()
    setNote('Message sent.')
    load()
  }

  async function flag(post: number, messageId?: number) {
    const reason = window.prompt('What is wrong with it?')?.trim()
    if (!reason) return
    const { error } = await db!.from('flags').insert({ post_id: post, message_id: messageId ?? null, reason })
    setNote(error ? `That report did not send. (${error.message})` : 'Reported. We will look at it.')
  }

  async function remove(post: number) {
    if (!window.confirm('Delete this post and its messages?')) return
    await discard(posts.find((p) => p.id === post)?.photos ?? [])
    const { error } = await db!.from('posts').delete().eq('id', post)
    if (error) return setNote(error.message)
    load()
  }

  const live = (p: Post) => p.status === 'approved' && new Date(p.expires_at) > new Date()
  // Your own posts are listed whatever their state; other people's only once approved.
  const listed = posts.filter((p) => (p.owner === user?.id || live(p)) && (filter === 'all' || p.kind === filter))
  const matchesFor = (p: Post) => posts.filter((o) => o.owner !== user?.id && live(o) && suits(p, o))
  const show = (id: number) => { setFilter('all'); setTimeout(() => document.getElementById(`post-${id}`)?.scrollIntoView({ behavior: 'smooth' }), 0) }

  return (
    <article>
      <h1>Flatmates in St Andrews</h1>
      <p className="lead">Find a flatmate, a room, or a whole flat or house.</p>
      <div className="safety">
        <strong>Before you pay anything</strong>
        <ul>
          <li>View the property, and never send money to someone you have not checked.</li>
          <li>Check the landlord on the <a href={REGISTER}>Scottish Landlord Register</a>.</li>
          <li>We cannot confirm that people posting are students or that details are true.</li>
        </ul>
      </div>
      <p role="status">{note}</p>
      {offline && <p>We could not connect just now. Check your signal, then <button type="button" onClick={load}>try again</button></p>}

      {!user && (
        <div className="report">
          <p>Sign in to see posts, add one or send a message.</p>
          {google
            ? <button onClick={() => db!.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here() } })}>Sign in with Google</button>
            : <form onSubmit={emailLink}><label>Your email (trial testers only)<input type="email" name="email" required /></label><button>Email me a sign-in link</button></form>}
        </div>
      )}

      {user && (
        <>
          <p className="small">Signed in as {user.email}. <button onClick={() => db!.auth.signOut().then(() => { setPosts([]); setMessages([]); setReady(false) })}>Sign out</button></p>
          {ready && !allowed && !offline && <p>The board is not open yet. We are still testing it.</p>}
          {ready && allowed && (
            <>
              <div className="chips" role="group" aria-label="Show">
                {(['all', ...Object.keys(KINDS)] as (Kind | 'all')[]).map((k) => (
                  <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{k === 'all' ? 'All' : k === 'looking' ? 'Wanted' : KINDS[k]}</button>
                ))}
              </div>
              <details className="report">
                <summary>Add a post</summary>
                <PostForm userId={user.id} onSaved={saved} />
              </details>

              {!listed.length && <p className="none">Nothing here yet.</p>}
              {listed.map((p) => p.owner === user.id ? (
                <div key={p.id} id={`post-${p.id}`} className="card post mine">
                  <span className="small">Your post · {p.status === 'pending' ? 'only you can see it until it has been checked' : p.status === 'rejected' ? 'not accepted' : live(p) ? `live until ${day(p.expires_at)}` : 'expired'}</span>
                  <PostSummary p={p} />
                  {!!matchesFor(p).length && (
                    <div className="matches">
                      <strong>Possible matches</strong>
                      {matchesFor(p).map((o) => <button key={o.id} type="button" onClick={() => show(o.id)}>{o.kind === 'looking' ? 'Wanted' : KINDS[o.kind]} · {o.area} · £{o.rent}</button>)}
                    </div>
                  )}
                  {messages.filter((m) => m.post_id === p.id).map((m) => (
                    <blockquote key={m.id}>
                      <LongText text={m.body} />
                      <span className="small">From <a href={`mailto:${m.sender_email}`}>{m.sender_email}</a>, {day(m.created_at)}. <button onClick={() => flag(p.id, m.id)}>Report message</button></span>
                    </blockquote>
                  ))}
                  {editing === p.id && (
                    <div className="report">
                      <p className="small">Once saved, your post is hidden from others until it has been checked again.</p>
                      <PostForm userId={user.id} post={p} onSaved={saved} />
                    </div>
                  )}
                  <div className="actions">
                    <button onClick={() => setEditing(editing === p.id ? null : p.id)}>{editing === p.id ? 'Cancel' : 'Edit post'}</button>
                    <button onClick={() => remove(p.id)}>Delete post</button>
                  </div>
                </div>
              ) : (
                <div key={p.id} id={`post-${p.id}`} className="card post">
                  <PostSummary p={p} />
                  {messages.some((m) => m.post_id === p.id) && <span className="small">You have sent a message about this.</span>}
                  <details className="report">
                    <summary>I’m interested</summary>
                    <form onSubmit={(e) => message(e, p.id)}>
                      <label>Your message<textarea name="body" required rows={3} /></label>
                      <p className="small">The person who posted will see your email address ({user.email}) so they can reply.</p>
                      <button>Send</button>
                    </form>
                  </details>
                  <div className="actions"><button onClick={() => flag(p.id)}>Report post</button></div>
                </div>
              ))}
            </>
          )}
        </>
      )}

      <h2>What we keep</h2>
      <p className="small">Your email address, your posts and your messages, so that the board works. Deleting a post removes its messages. To have your account removed, ask us.</p>
    </article>
  )
}
