'use client'
import { useEffect, useState } from 'react'
import { links } from '../lib/photos'

export default function Photos({ paths }: { paths?: string[] }) {
  const [urls, setUrls] = useState<string[]>([])
  const key = (paths ?? []).join()
  useEffect(() => { if (key) links(key.split(',')).then(setUrls) }, [key])
  if (!urls.length) return null
  return (
    <div className="photos">
      {urls.map((u, i) => <a key={u} href={u} target="_blank" rel="noreferrer"><img src={u} alt={`Photo ${i + 1}`} loading="lazy" /></a>)}
    </div>
  )
}
