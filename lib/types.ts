export type Place = {
  id: string; slug: string; name: string; category: string; label: string
  lat: number; lon: number; address: string; hours: string; closed: boolean
  phone: string; website: string
}
export const CATEGORIES: [string, string, string][] = [
  ['charity', 'Charity shops', '♻️'], ['food', 'Food shops', '🛒'], ['cafe', 'Cafes and restaurants', '☕'],
  ['pubs', 'Pubs and bars', '🍺'], ['health', 'Health and pharmacy', '💊'], ['beauty', 'Hair and beauty', '✂️'],
  ['clothing', 'Clothes and shoes', '👕'], ['home', 'Home and hardware', '🛋️'], ['books', 'Books and gifts', '🎁'],
  ['tech', 'Tech and repairs', '📱'], ['services', 'Services', '🧺'], ['sport', 'Sport and golf', '⛳'],
  ['travel', 'Bikes, cars and taxis', '🚲'],
]
