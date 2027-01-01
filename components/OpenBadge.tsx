'use client'
import { useEffect, useState } from 'react'
import { isOpen } from '../lib/open'

export default function OpenBadge({ hours, lat, lon }: { hours: string; lat: number; lon: number }) {
  const [open, setOpen] = useState<boolean | null>(null)
  useEffect(() => setOpen(isOpen(hours, lat, lon)), [hours, lat, lon])
  if (open === null) return null
  return <span className={open ? 'badge open' : 'badge shut'}>{open ? 'Open now' : 'Closed now'}</span>
}
