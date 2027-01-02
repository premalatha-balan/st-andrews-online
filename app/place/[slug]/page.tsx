import type { Metadata } from 'next'
import { getPlaces } from '../../../lib/places'
import PlaceDetails from '../../../components/PlaceDetails'

type Props = { params: Promise<{ slug: string }> }
export const generateStaticParams = () => getPlaces().map((p) => ({ slug: p.slug }))
const find = async (params: Props['params']) => {
  const { slug } = await params
  return getPlaces().find((p) => p.slug === slug)!
}
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await find(params)
  return { title: `${p.name}, ${p.label}`, description: `${p.label} in St Andrews. ${p.address}` }
}

export default async function PlacePage({ params }: Props) {
  const p = await find(params)
  return (
    <article>
      <a href="/">← All places</a>
      <h1>{p.name}</h1>
      <PlaceDetails place={p} />
    </article>
  )
}
