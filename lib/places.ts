import fs from 'node:fs'
import path from 'node:path'
import type { Place } from './types'

// raw OpenStreetMap tag -> [category, friendly label]
const KINDS: Record<string, [string, string]> = {
  'shop=charity': ['charity', 'Charity shop'],
  'shop=supermarket': ['food', 'Supermarket'], 'shop=convenience': ['food', 'Convenience store'],
  'shop=bakery': ['food', 'Bakery'], 'shop=butcher': ['food', 'Butcher'], 'shop=deli': ['food', 'Deli'],
  'shop=farm': ['food', 'Farm shop'], 'shop=alcohol': ['food', 'Drinks shop'], 'craft=winery': ['food', 'Wine shop'],
  'amenity=cafe': ['cafe', 'Cafe'], 'amenity=restaurant': ['cafe', 'Restaurant'], 'amenity=fast_food': ['cafe', 'Takeaway'],
  'amenity=pub': ['pubs', 'Pub'], 'amenity=bar': ['pubs', 'Bar'],
  'amenity=pharmacy': ['health', 'Pharmacy'], 'amenity=doctors': ['health', 'Doctor or clinic'],
  'amenity=dentist': ['health', 'Dentist'], 'amenity=hospital': ['health', 'Hospital'],
  'shop=optician': ['health', 'Optician'], 'healthcare=optometrist': ['health', 'Optician'],
  'shop=health_food': ['health', 'Health shop'], 'amenity=veterinary': ['health', 'Vet'],
  'shop=hairdresser': ['beauty', 'Hairdresser or barber'], 'shop=beauty': ['beauty', 'Beauty salon'], 'shop=perfumery': ['beauty', 'Perfume shop'],
  'shop=clothes': ['clothing', 'Clothing'], 'shop=shoes': ['clothing', 'Shoes'], 'shop=bag': ['clothing', 'Bags'],
  'shop=jewelry': ['clothing', 'Jewellery'], 'shop=watches': ['clothing', 'Watches'],
  'shop=sports': ['sport', 'Golf and sports shop'], 'shop=outdoor': ['sport', 'Outdoor shop'],
  'leisure=sports_centre': ['sport', 'Sports centre'], 'leisure=fitness_centre': ['sport', 'Gym'],
  'shop=doityourself': ['home', 'Hardware and DIY'], 'shop=interior_decoration': ['home', 'Homeware'],
  'shop=carpet': ['home', 'Carpets and rugs'], 'shop=garden_centre': ['home', 'Garden centre'], 'shop=trade': ['home', 'Trade supplier'],
  'shop=books': ['books', 'Books and stationery'], 'shop=stationery': ['books', 'Stationery'], 'shop=gift': ['books', 'Gifts'],
  'shop=florist': ['books', 'Florist'], 'shop=christmas': ['books', 'Christmas shop'], 'shop=psychic': ['books', 'Crystals and gifts'],
  'shop=electronics': ['tech', 'Electronics'], 'shop=mobile_phone': ['tech', 'Mobile phones'], 'craft=electronics_repair': ['tech', 'Phone and tech repair'],
  'shop=laundry': ['services', 'Laundry'], 'shop=dry_cleaning': ['services', 'Dry cleaning'], 'shop=tailor': ['services', 'Tailor'],
  'shop=copyshop': ['services', 'Post, print and parcels'], 'craft=key_cutter': ['services', 'Keys and repairs'], 'craft=plasterer': ['services', 'Plasterer'],
  'amenity=post_office': ['services', 'Post office'], 'amenity=bank': ['services', 'Bank'], 'office=estate_agent': ['services', 'Estate and letting agent'],
  'shop=travel_agency': ['services', 'Travel agent'], 'amenity=library': ['services', 'Library'], 'amenity=police': ['services', 'Police'],
  'amenity=cinema': ['services', 'Cinema'], 'shop=bookmaker': ['services', 'Bookmaker'], 'shop=e-cigarette': ['services', 'Vape shop'],
  'shop=bicycle': ['travel', 'Bike shop'], 'shop=car_repair': ['travel', 'Car repair'], 'shop=car': ['travel', 'Car dealer'],
  'amenity=fuel': ['travel', 'Petrol station'], 'amenity=taxi': ['travel', 'Taxi rank'],
}

// Laundry rooms inside University halls, which the public cannot use.
const HALLS = ['n14389139411', 'n14389139412', 'w137111217']

const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export function getPlaces(): Place[] {
  const rows = fs.readFileSync(path.join(process.cwd(), 'data/osm.psv'), 'utf8').trim().split('\n')
  return rows.map((row) => {
    const [id, name, kind, lat, lon, address, hours, phone, website] = row.split('|')
    const known = KINDS[kind]
    if (!known) throw new Error(`No category for ${kind} (${name})`)
    return {
      id, slug: `${slugify(name)}-${id}`, name, category: known[0], label: HALLS.includes(id) ? 'Halls laundry, University students only' : known[1],
      lat: Number(lat), lon: Number(lon), address: address === 'St Andrews' ? '' : address,
      hours: hours === 'closed' ? '' : hours, closed: hours === 'closed', phone, website,
    }
  }).filter((p) => !p.closed).sort((a, b) => a.name.localeCompare(b.name))
}
