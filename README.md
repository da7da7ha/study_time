# study_time

A calm focus timer for ISIMM software engineering students (L1 to L3). French and English.

## Setup

```bash
npm install
cp .env.example .env.local   # fill in the keys you need; never commit .env.local
npm run dev                  # http://localhost:3000
```

## Scripts

- `npm run dev`: local server
- `npm run lint`: ESLint
- `npm run build`: production build
- `npm test`: unit tests (vitest)
- `npm run build:index`: rebuild the course index in `public/data` from the source repos (see `docs/course-layout.md`)

## Notes

- Interface text lives in `lib/i18n/fr.json` and `lib/i18n/en.json`. TypeScript fails the build if the two files have different keys.
- Radio stations are in `data/playlists.ts`. They are placeholders until real YouTube playlist links are added.
- Music search needs `YOUTUBE_API_KEY` (YouTube Data API v3) in `.env.local`. Without it, pasting a YouTube link still works.
- The layout follows [ghir-a9ra-barka](https://github.com/Rayen12348/ghir-a9ra-barka) by Rayen12348, with permission.
- Colors are the "Paper and moss" tokens in `app/globals.css` (`bg-paper`, `text-ink`, `text-moss`, ...).
- API keys are only read by server routes. Never prefix them with `NEXT_PUBLIC_`.
