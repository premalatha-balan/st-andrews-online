import Directory from '../components/Directory'
import { getPlaces } from '../lib/places'

export default function Home() {
  return (
    <>
      <h1>Find what is where in St Andrews</h1>
      <p className="lead">Shops, charity shops and services in one place, for students and for family far away.</p>
      <Directory places={getPlaces()} />
    </>
  )
}
