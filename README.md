# St Andrews Online

Directory of shops and services in St Andrews. Next.js static export.

    npm install
    npm run dev      # local preview
    npm run build    # static site in out/

Listings are in `data/osm.psv` (id|name|tag|lat|lon|address|hours|phone|website),
from OpenStreetMap on 1 Jan 2027 (ODbL), with four charity shop addresses added
from project research. Categories are mapped in `lib/places.ts`.

Deploy: Render static site. Build `npm ci && npm run build`, publish `out` (see render.yaml).
