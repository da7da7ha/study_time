# study_time

A calm focus timer for ISIMM software engineering students (L1 to L3). French and English.

 [study_time](https://studytime-nine-woad.vercel.app/)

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

- Music comes from [Jamendo](https://www.jamendo.com) . Non-commercial use only. The radio shows the artist, the licence and a link to each track.
- The courses are shared by [aliknis](https://github.com/aliknis): [L1](https://github.com/aliknis/ISIMM-L1-Info-Cours), [L2](https://github.com/aliknis/ISIMM-L2-Info-Cours), [L3](https://github.com/aliknis/ISIMM-L3-Info-Cours).
