# St Andrews Online

Directory of shops and services in St Andrews. Next.js static export.

    npm install
    npm run dev      # local preview
    npm run build    # static site in out/

Listings are in `data/osm.psv` (id|name|tag|lat|lon|address|hours|phone|website),
from OpenStreetMap on 1 Jan 2027 (ODbL), with four charity shop addresses added
from project research. Categories are mapped in `lib/places.ts`.

Deploy: Render static site. Build `npm ci && npm run build`, publish `out` (see render.yaml).

## Reports and corrections

Visitors report a mistake on a place page; an admin approves it at `/admin/`; the
site reads approved corrections when it loads. To switch on:

1. Create a Supabase project and run `supabase/schema.sql`, then add your email to `admins`.
2. In Supabase Auth, set the site URL to the live site and allow `<site>/admin/` as a redirect.
3. In Render, set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.
