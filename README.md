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
- Music comes from [Jamendo](https://www.jamendo.com) and needs `JAMENDO_CLIENT_ID` in `.env.local`. Non-commercial use only. The radio shows the artist, the licence and a link to each track.
- The courses are shared by [aliknis](https://github.com/aliknis): [L1](https://github.com/aliknis/ISIMM-L1-Info-Cours), [L2](https://github.com/aliknis/ISIMM-L2-Info-Cours), [L3](https://github.com/aliknis/ISIMM-L3-Info-Cours).
- The layout follows [ghir-a9ra-barka](https://github.com/Rayen12348/ghir-a9ra-barka) by Rayen12348, with permission.
- Colors are the "Paper and moss" tokens in `app/globals.css` (`bg-paper`, `text-ink`, `text-moss`, ...).
- API keys are only read by server routes. Never prefix them with `NEXT_PUBLIC_`.
