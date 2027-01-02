'use client'
import { usePathname } from 'next/navigation'

const TABS = [['/', 'Shops & services'], ['/flatmates/', 'Flatmates']]

export default function Tabs() {
  const path = usePathname()
  return (
    <nav className="tabs">
      {TABS.map(([href, name]) => (
        <a key={href} href={href} aria-current={path.replace(/\/$/, '') === href.replace(/\/$/, '') ? 'page' : undefined}>{name}</a>
      ))}
    </nav>
  )
}
