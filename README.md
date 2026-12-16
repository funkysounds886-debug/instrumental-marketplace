# Beat Vault Afrika

A free (0-budget) static marketplace for African instrumentals: fans stream
tagged demos for free, artists buy commercial licenses, producers keep 95%
and the platform keeps 5%. Hosted for free on GitHub Pages - no server,
no monthly fees.

## What's included

- **Home** (`index.html`) - hero, trending beats, latest releases (filterable
  by genre), featured producers, licensing pricing
- **Beat detail** (`beat-detail.html?id=<beat-id>`) - playable demo, license
  options ($0 demo / $8 unlimited / $30 bundle), producer follow
- **Checkout** (`checkout.html`) - order form with validation. Demo mode
  saves the order in the browser and shows a receipt; no money is charged
- **Upload** (`upload.html`) - producer submission form with validation.
  Demo mode saves the details in the browser (the audio file is validated
  but not uploaded yet)
- **Producer dashboard** (`producer-dashboard.html`) - earnings, sales table
  and submitted beats, computed from real local orders (sample data is
  clearly labelled until the first purchase)
- **Audio previews** - every play button drives one shared mini player.
  Previews that ship today are short synthesized loops (see below)

## Run locally

Never open the files with `file://` - the catalog is fetched with `fetch()`
and needs HTTP:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Adding a real beat

1. Drop the preview audio in `assets/audio/` (MP3, WAV or OGG).
2. Add an entry to `data/beats.json` with a unique `id`, title, producer,
   genre, BPM, price, `cover` gradient (`c1`-`c8`) and the audio path.
3. That beat instantly appears on the home page, trending list and its own
   detail/checkout pages. No HTML editing needed.

Demo previews are generated with the Python standard library - no samples,
nothing to license:

```bash
python3 tools/make_demo_audio.py   # regenerates assets/audio/*.wav
```

Replace those WAVs with real tagged previews whenever you have them.

## Free-tier backend (optional, 0 budget)

The site works with no backend. To switch on real accounts, audio uploads
and server-side orders, create a free Supabase project (free tier is enough
for launch), run `supabase/schema.sql`, then paste your project URL and anon
key into `js/config.js`. Step-by-step: [`supabase/README.md`](supabase/README.md).

## Taking real payments (later)

No monthly fee needed: connect Paystack (Africa-focused) or Stripe payment
links when ready. The checkout already computes the 95% producer payout and
5% fee per order - swap the demo "Complete Purchase" handler in `js/app.js`
for a redirect to your payment link / checkout session.

## Project layout

```
index.html  beat-detail.html  checkout.html  upload.html  producer-dashboard.html
styles.css                  (all styles - base + pages + player)
data/beats.json             (the whole catalog)
assets/audio/               (preview audio)
js/catalog.js  js/player.js  js/store.js  js/app.js  js/backend.js  js/config.js
tools/make_demo_audio.py    (regenerates placeholder previews)
supabase/schema.sql         (optional free backend)
```

## Brand direction

- fans can stream and download tagged demos for free
- producers sell commercial licenses transparently
- the platform earns a 5% commission on commercial use sales
- producers keep 95% of the sale value
