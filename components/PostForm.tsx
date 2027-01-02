'use client'
import { useState } from 'react'
import { db } from '../lib/db'
import { KINDS, type Kind, type Post } from '../lib/board'
import { MAX_PHOTOS, discard, upload } from '../lib/photos'
import Photos from './Photos'

// Adds a new post, or changes an existing one when `post` is given.
export default function PostForm({ userId, post, onSaved }: { userId: string; post?: Post; onSaved: () => void }) {
  const [kind, setKind] = useState<Kind>(post?.kind ?? 'room')
  const [kept, setKept] = useState(post?.photos ?? [])
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const f = new FormData(form)
    const text = (k: string) => String(f.get(k) ?? '').trim()
    const let_ = kind !== 'looking'
    const files = f.getAll('photos').filter((x): x is File => x instanceof File && x.size > 0)
    if (kept.length + files.length > MAX_PHOTOS) return setError(`A post can have up to ${MAX_PHOTOS} photos.`)
    setSending(true)
    setError('')
    let added: string[] = []
    try { added = await upload(files, userId) } catch (err) {
      setSending(false)
      return setError(`A photo did not upload. Try a different one. (${(err as Error).message})`)
    }
    const area = text('area'), rent = Number(text('rent')), from = text('available_from'), details = text('details')
    const bedrooms = kind === 'whole' ? Number(text('bedrooms')) : null
    const reg = (let_ && text('reg_number')) || null, epc = (let_ && text('epc')) || null, hmo = (let_ && text('hmo')) || null
    const photos = [...kept, ...added]
    const { error } = post
      ? await db!.rpc('edit_post', { p_id: post.id, p_area: area, p_rent: rent, p_from: from, p_bedrooms: bedrooms, p_details: details, p_reg: reg, p_epc: epc, p_hmo: hmo, p_photos: photos })
      : await db!.from('posts').insert({ kind, area, rent, available_from: from, details, bedrooms, reg_number: reg, epc, hmo, photos })
    setSending(false)
    if (error) {
      await discard(added)
      return setError(`That did not save. You can have three posts at a time. (${error.message})`)
    }
    if (post) await discard((post.photos ?? []).filter((p) => !kept.includes(p)))
    else { form.reset(); setKept([]) }
    onSaved()
  }

  return (
    <form onSubmit={save}>
      <label>What are you posting?
        <select value={kind} disabled={!!post} onChange={(e) => setKind(e.target.value as Kind)}>{Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </label>
      <label>Rough area (not the exact address)<input name="area" required minLength={2} maxLength={60} defaultValue={post?.area} /></label>
      <label>{kind === 'looking' ? 'Your budget, £ a month' : kind === 'whole' ? 'Rent for the whole property, £ a month' : 'Rent for the room, £ a month'}<input name="rent" type="number" min={1} max={20000} required defaultValue={post?.rent} /></label>
      <label>Available or needed from<input name="available_from" type="date" required defaultValue={post?.available_from} /></label>
      {kind === 'whole' && <label>Number of bedrooms<input name="bedrooms" type="number" min={1} max={20} required defaultValue={post?.bedrooms ?? undefined} /></label>}
      {kind !== 'looking' && (
        <>
          <p className="small">In Scotland, adverts for a let should show the landlord registration number and EPC rating. Add them if you can.</p>
          <label>Landlord registration number, or “landlord registration pending” (optional)<input name="reg_number" minLength={5} maxLength={60} defaultValue={post?.reg_number ?? ''} /></label>
          <label>Energy rating (EPC) (optional)
            <select name="epc" defaultValue={post?.epc ?? ''}><option value="">Choose</option>{[...'ABCDEFG'].map((x) => <option key={x}>{x}</option>)}</select>
          </label>
          <label>Does it have an HMO licence? (optional)
            <select name="hmo" defaultValue={post?.hmo ?? ''}><option value="">Choose</option><option value="yes">Yes</option><option value="no">No</option><option value="unsure">I do not know</option></select>
          </label>
        </>
      )}
      <label>A few lines about it<textarea name="details" required minLength={10} rows={post ? 8 : 4} defaultValue={post?.details} /></label>
      {kept.map((path, i) => (
        <div key={path} className="kept">
          <Photos paths={[path]} />
          <button type="button" onClick={() => setKept(kept.filter((p) => p !== path))}>Remove photo {i + 1}</button>
        </div>
      ))}
      <label>{post ? 'Add photos' : 'Photos'} (optional, up to {MAX_PHOTOS})<input name="photos" type="file" accept="image/*" multiple /></label>
      <p className="small">Only upload your own photos, without people, names or documents in them.</p>
      <p className="small">Do not include your phone number, email or exact address. Posts are checked first and last 30 days.</p>
      <button disabled={sending}>{sending ? 'Sending…' : post ? 'Save and send for checking' : 'Send for checking'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  )
}
