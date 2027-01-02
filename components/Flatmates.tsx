'use client'
import { useCallback, useEffect, useState } from 'react'
import { db } from '../lib/db'
import { KINDS, day, type Kind, type Message, type Post } from '../lib/board'
import PostSummary from './PostSummary'
import LongText from './LongText'
import { MAX_PHOTOS, discard, upload } from '../lib/photos'

const REGISTER = 'https://www.landlordregistrationscotland.gov.uk'

export default function Flatmates() {
  const [user, setUser] = useState<{ id: string; email: string } | null>(null)
  const [ready, setReady] = useState(false)
  const [google, setGoogle] = useState(false)
  const [allowed, setAllowed] = useState(false)
  const [posts, setPosts] = useState<Post[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [filter, setFilter] = useState<Kind | 'all'>('all')
  const [kind, setKind] = useState<Kind>('room')
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)

  const load = useCallback(async () => {
    const [can, p, m] = await Promise.all([
      db!.rpc('can_use_board'),
      db!.from('posts').select('*').order('created_at', { ascending: false }),
      db!.from('messages').select('*').order('created_at'),
    ])
    const error = can.error ?? p.error ?? m.error
    if (error) setNote(error.message)
    setAllowed(can.data === true)
    setPosts(p.data ?? [])
    setMessages(m.data ?? [])
    setReady(true)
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

  async function add(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const text = (k: string) => String(f.get(k) ?? '').trim()
    const let_ = kind !== 'looking'
    const files = f.getAll('photos').filter((x): x is File => x instanceof File && x.size > 0)
    if (files.length > MAX_PHOTOS) return setNote(`Please choose up to ${MAX_PHOTOS} photos.`)
    setSending(true)
    setNote(files.length ? 'Uploading photos…' : '')
    let photos: string[] = []
    try { photos = await upload(files, user!.id) } catch (err) {
      setSending(false)
      return setNote(`A photo did not upload. Try a different one. (${(err as Error).message})`)
    }
    const { error } = await db!.from('posts').insert({
      photos,
      kind, area: text('area'), rent: Number(text('rent')), available_from: text('available_from'), details: text('details'),
      bedrooms: kind === 'whole' ? Number(text('bedrooms')) : null,
      reg_number: (let_ && text('reg_number')) || null, epc: (let_ && text('epc')) || null, hmo: (let_ && text('hmo')) || null,
    })
    setSending(false)
    if (error) await discard(photos)
    if (error) return setNote(`That did not save. You can have three posts at a time. (${error.message})`)
    form.reset()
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

  const mine = posts.filter((p) => p.owner === user?.id)
  const others = posts.filter((p) => p.owner !== user?.id && p.status === 'approved' && new Date(p.expires_at) > new Date() && (filter === 'all' || p.kind === filter))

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
          {ready && !allowed && <p>The board is not open yet. We are still testing it.</p>}
          {ready && allowed && (
            <>
              <details className="report">
                <summary>Add a post</summary>
                <form onSubmit={add}>
                  <label>What are you posting?
                    <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                  </label>
                  <label>Rough area (not the exact address)<input name="area" required minLength={2} maxLength={60} /></label>
                  <label>{kind === 'looking' ? 'Your budget, £ a month' : kind === 'whole' ? 'Rent for the whole property, £ a month' : 'Rent for the room, £ a month'}<input name="rent" type="number" min={1} max={20000} required /></label>
                  <label>Available or needed from<input name="available_from" type="date" required /></label>
                  {kind === 'whole' && <label>Number of bedrooms<input name="bedrooms" type="number" min={1} max={20} required /></label>}
                  {kind !== 'looking' && (
                    <>
                      <p className="small">In Scotland, adverts for a let should show the landlord registration number and EPC rating. Add them if you can.</p>
                      <label>Landlord registration number, or “landlord registration pending” (optional)<input name="reg_number" minLength={5} maxLength={60} /></label>
                      <label>Energy rating (EPC) (optional)
                        <select name="epc" defaultValue=""><option value="">Choose</option>{[...'ABCDEFG'].map((x) => <option key={x}>{x}</option>)}</select>
                      </label>
                      <label>Does it have an HMO licence? (optional)
                        <select name="hmo" defaultValue=""><option value="">Choose</option><option value="yes">Yes</option><option value="no">No</option><option value="unsure">I do not know</option></select>
                      </label>
                    </>
                  )}
                  <label>A few lines about it<textarea name="details" required minLength={10} rows={4} /></label>
                  <label>Photos (optional, up to {MAX_PHOTOS})<input name="photos" type="file" accept="image/*" multiple /></label>
                  <p className="small">Only upload your own photos, without people, names or documents in them.</p>
                  <p className="small">Do not include your phone number, email or exact address. Posts are checked first and last 30 days.</p>
                  <button disabled={sending}>{sending ? 'Sending…' : 'Send for checking'}</button>
                </form>
              </details>

              {!!mine.length && <h2>Your posts</h2>}
              {mine.map((p) => (
                <div key={p.id} className="card post">
                  <PostSummary p={p} />
                  <span className="small">{p.status === 'pending' ? 'Waiting to be checked' : p.status === 'rejected' ? 'Not accepted' : new Date(p.expires_at) > new Date() ? `Live until ${day(p.expires_at)}` : 'Expired'}</span>
                  {messages.filter((m) => m.post_id === p.id).map((m) => (
                    <blockquote key={m.id}>
                      <LongText text={m.body} />
                      <span className="small">From <a href={`mailto:${m.sender_email}`}>{m.sender_email}</a>, {day(m.created_at)}. <button onClick={() => flag(p.id, m.id)}>Report message</button></span>
                    </blockquote>
                  ))}
                  <div className="actions"><button onClick={() => remove(p.id)}>Delete post</button></div>
                </div>
              ))}

              <h2>Posts</h2>
              <div className="chips">
                {(['all', ...Object.keys(KINDS)] as (Kind | 'all')[]).map((k) => (
                  <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{k === 'all' ? 'All' : KINDS[k]}</button>
                ))}
              </div>
              {!others.length && <p className="none">Nothing here yet.</p>}
              {others.map((p) => (
                <div key={p.id} className="card post">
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
