'use client'
import { useState } from 'react'

// Shows the start of long text, with a button for the rest.
export default function LongText({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const long = text.length > 200 || text.split('\n').length > 4
  const short = text.split('\n').slice(0, 4).join('\n').slice(0, 200).trimEnd() + '…'
  return (
    <span className="text">
      {long && !open ? short : text}
      {long && <> <button type="button" className="more" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Less' : 'More'}</button></>}
    </span>
  )
}
