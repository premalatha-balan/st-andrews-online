import './globals.css'
import Tabs from '../components/Tabs'
import type { Metadata, Viewport } from 'next'

export const metadata: Metadata = {
  title: { default: 'St Andrews Online: every shop and service in town', template: '%s · St Andrews Online' },
  description: 'Find shops, charity shops and services in St Andrews, where they are and when they open.',
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <header><a href="/">St Andrews Online</a><a href="/about/">About</a></header>
        <Tabs />
        <main>{children}</main>
        <footer>
          Listing data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> (ODbL).
          Early preview: details have not yet been checked in person.
        </footer>
      </body>
    </html>
  )
}
