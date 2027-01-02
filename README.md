# Trip companion

Offline-first PWA for north Phuket and the Ko Yao islands, in Polish and English. Preact, Vite, MapLibre and Protomaps. No backend.

## Private itinerary

Flights, stays, dates and transfers live in `private/trip.json`, the list of places in `private/places.json`. Git ignores both. Only the encrypted `public/trip.sealed.json` is published (AES-256-GCM, key from PBKDF2-SHA256 with 1,000,000 rounds). The passphrase is in `private/passphrase.txt`. Keep a backup of `private/`.

After editing either file run `npm run seal`, then build and publish. Phones that are already unlocked pick up the change without asking again.
To change the passphrase, edit the file, delete `public/trip.sealed.json` and seal again. Old copies stay readable with the old passphrase.

## First run

Phones have to install the app: a browser tab shows only the installation steps and SOS. Then come the passphrase and the offline download. A computer shows a QR code and may continue in the browser.

## Shared plan

Tiles and stars stay in the phone's storage. Plan, Sync phones shows them as a QR code or text and merges what the other phone sends; for each tile the later change wins. Codes hold day numbers, not dates, but they are not encrypted. Place names are ids: renaming one drops it from saved plans.

## Dishes and menu scanner

`src/data/dishes.ts` holds the dishes, `src/data/dish-photos.json` the photo credits for `public/food/`. `scripts/dishes.test.mjs` fails when an ingredient's allergen is not declared.

The scanner reads a photo on the phone: PaddleOCR models find the lines and read Thai, `src/lib/match.ts` compares the letter probabilities with the dish names, so a name is found even when the best guess for a letter is wrong. English spellings are compared by sound. Lines without a match are decoded word by word. It is about 25 MB, so `src/lib/pack.ts` saves it only after the app itself is saved. Photos stay in memory and are never stored.

Models in `public/ocr/` (Apache-2.0): `det.onnx` is PP-OCRv6_tiny_det, `rec.onnx` is th_PP-OCRv5_mobile_rec, `dict.json` its characters. They run on onnxruntime-web (MIT).

## Recordings

`public/voice.bin` holds every phrase, allergy card, number and dish name as MP3, made with the female and male voices of [MakHamTTS](https://huggingface.co/pythainlp/MakHamTTS) and FastThaiG2P (both Apache-2.0). `src/data/spoken.ts` lists the texts. After changing one run `uv run scripts/voice.py` and read the sounds it prints: the pronunciation step gets some words wrong, and `SPOKEN` in the script corrects them. `npm run check` fails when a recording is missing or stale.

Driver cards contain the addresses, so their recordings (texts in `private/say.json`) go into the encrypted itinerary: run `npm run seal` afterwards.

## Commands

| | |
|---|---|
| `npm run dev` | Development server |
| `npm run seal` | Encrypt the itinerary and places |
| `uv run scripts/voice.py` | Record new or changed Thai texts (needs uv and ffmpeg) |
| `npm run check` | Types, tide, sync, dish, menu matching, recording and changelog tests |
| `npm run build` | Build to `dist/`, then fail if private details leaked |
| `node scripts/e2e.mjs webkit out/` | Browser run (needs `npm run preview -- --port 4179`) |
| `node scripts/setup.e2e.mjs out/` | First visit: installation steps on each kind of device (same server) |
| `node scripts/food.e2e.mjs webkit out/ [photos]` | Dishes and menu scanner, optionally with your own menu photos (same server) |
| `node scripts/voice.e2e.mjs webkit out/` | Plays recordings of phrases, dishes and cards (same server) |
| `node scripts/sync.e2e.mjs out/` | Two-phone sync through a fake camera (same server) |

Run the build locally before each push: only there can the leak check compare against the real itinerary.

Add `?now=<ISO time>` to the address to preview another moment of the trip.

## Versions

`src/data/changelog.ts` is the changelog the app shows under Guide, What’s new. With every published change add an entry in both languages and run `npm version <x.y.z> --no-git-tag-version`; `npm run check` fails when the two differ. Minor for something new, patch for fixes and improvements. The list is public, so nothing from the itinerary goes in.

## Publishing

`.github/workflows/pages.yml` deploys `main` to GitHub Pages. In the repository settings set Pages, Source to "GitHub Actions".

## Data

- Map: Protomaps build of 25 December 2026, © OpenStreetMap contributors (ODbL)
- Shops, ATMs, pharmacies: OpenStreetMap through Overpass, `scripts/pois.mjs`
- Tides: harmonic fit to the Ko Taphao Noi gauge (UHSLC 148). Times only, not for navigation
- Weather: Open-Meteo. Exchange rates: Frankfurter

Commits carry the git author's name and email. In a public repository use GitHub's `noreply` address: `git config user.email <id>+<login>@users.noreply.github.com`.
