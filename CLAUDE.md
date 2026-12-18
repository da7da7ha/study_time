# study_time

A focus website for software engineering students (ISIMM, L1 to L3). The student picks a year, opens the timer, studies a chapter, and each finished session lights up that chapter in a "galaxy" of progress. Music, in-site web search and a study chatbot sit in side panels.

Read this whole file before doing anything. Work one step at a time (see Build order). Before a big change, show a short plan and wait for a yes.

## Goals

- Help students stay on task. Every feature must pass one test: does it help the student keep studying?
- The main screen is the timer, not a menu.
- Free to run for a small group of friends. No accounts in version 1.

## Stack

- Next.js (App Router) with TypeScript (strict) and Tailwind CSS
- Server routes (`app/api/*`) hold all secret keys. Hosting target: Vercel free plan. (GitHub Pages is static only and cannot run the server routes.)
- Progress, settings and chosen year are stored in `localStorage`. No database for now.
- Galaxy: plain SVG and links in a fixed circle, one star per subject. No physics library.
- Languages: French and English with a switch. Default French. All interface text lives in translation files, never hardcoded in components. Course content stays in its original language.

## Design: "Paper and moss" (light theme)

Calm, warm, low glare. One accent color for focus, and a different warm color for breaks.

| Token | Value | Use |
|---|---|---|
| paper | `#F1EDE3` | page background |
| paper-line | `#DDD7C7` | ring track, borders, lines |
| ink | `#1F2A24` | main text |
| ink-muted | `#5E665B` | secondary text (verify at least 4.5:1 contrast on paper, darken if not) |
| moss | `#3F7A5A` | focus accent, studied part of the galaxy rings |
| clay | `#D08A5B` | break accent |
| node-off | `#CFC8B6` | files not studied yet |

Rules:
- Flat design. No gradients, glows or neon. No red near the timer.
- When a break starts, the accent changes from moss to clay so it is noticed without reading.
- Respect `prefers-reduced-motion`. The break "breathing ring" is optional and must stop when reduced motion is on.
- Everything works with the keyboard. Space starts or pauses the timer.
- Add a dark mode later, only after version 1 is done.

Design skills: if the `ui-ux-pro-max` skill is installed, use it for layout, typography, spacing, accessibility checks and Next.js with Tailwind patterns. The palette and tokens in this file ALWAYS win over any style, color or font the skill suggests. Do not switch to another style. If you generate a design system file (for example `design-system/study_time/MASTER.md`), it must use the tokens above. Do not run two design generators on the same screen.

## Features

1. **Year choice.** First visit asks 1st, 2nd or 3rd year. Saved in `localStorage`, changeable from the header.
2. **Timer (main screen).** Pomodoro 25 / 5 / 15, adjustable. A field "What are you studying?" lets the student pick a subject and chapter. Compute remaining time from timestamps (`Date.now()`), not by counting `setInterval` ticks, so it stays correct when the tab is in the background. Show the remaining time in `document.title`. A soft chime at the end is optional and off by default.
3. **Galaxy.** One star per subject of the chosen year, with its code and full name. A ring shows how many of the subject's files are studied. Clicking a star opens the subject page: a table of every PDF by type, with search, filters, a "studied" box, "Study this" and "Open PDF". A file is studied when a finished focus session is saved for it or when its box is ticked; the latest of the two wins. Older versions never count. File ids must be stable (year and exact repo path). Later: a simple "least studied" hint.
   - Subject codes are in `data/subject-codes.ts`. The browser loads only the chosen year's index.
4. **Music.** YouTube IFrame Player with a few playlists chosen by us.
   - The player must stay visible and at least 200 x 200 px. Do NOT hide it, clip it, or extract audio. This is required by YouTube's API policies.
   - Search: `app/api/music/search` calls the YouTube Data API only when Enter is pressed. Google allows 100 searches per day for the whole site (December 2026). Answers are cached for 24 hours and never used after that. Nothing from the API goes into `localStorage`.
   - Without a key or quota, pasting a YouTube link still works.
5. **Search.** In-site web search through a server route calling Tavily (free tier is about 1,000 credits per month, no card). Cache repeated queries and rate limit per IP. Show the result list inside the app. Results open in a new tab, because many sites refuse to be embedded.
6. **Chatbot.** Side panel calling Groq (OpenAI-compatible API) from a server route, streaming the answer.
   - Model name comes from the `GROQ_MODEL` environment variable (suggested: a Qwen model). Check the current model list and free limits on the Groq console before choosing, because they change.
   - System prompt: a study helper for software engineering students, answers in the student's language, short and clear, admits when unsure.
   - It receives the current subject and chapter title as context, so "explain this chapter" works.
   - Reading PDF text for answers is NOT part of version 1.

## Course data

Source repos (public, by `aliknis`, who invites reuse; credit him in the footer and link to the repos):

- `aliknis/ISIMM-L1-Info-Cours`
- `aliknis/ISIMM-L2-Info-Cours`
- `aliknis/ISIMM-L3-Info-Cours` (still being updated this year)

Rules:
- Do NOT copy the PDFs into this repo. They are very large (hundreds of MB). Store only a small index.
- `scripts/build-index.mjs` reads each repo's file tree with the GitHub API (`/repos/{owner}/{repo}/git/trees/main?recursive=1`; handle a truncated result) and writes `public/data/courses-L1.json`, `courses-L2.json`, `courses-L3.json`. Use a `GITHUB_TOKEN` when available, because unauthenticated calls are limited to 60 per hour.
- Index fields: stable id, year, semester, subject, type, title, file path, size, link.
- Step zero: inspect the folder layout inside `Semestre1` and `Semestre2` of each repo and write what you find in `docs/course-layout.md`. Do not guess the subject and type naming.
- Skip `README.md` files. The L3 README contains Google Classroom join codes. Never put those anywhere in this project.
- Test how PDFs open from a link (GitHub raw, jsDelivr, or the GitHub page). jsDelivr refuses very large files, so keep a fallback to the GitHub file page.
- The index script should be re-runnable, so new L3 files appear without manual work.

## Environment variables

Put these in `.env.local` (never commit it) and keep a `.env.example` with empty values.

```
TAVILY_API_KEY=
GROQ_API_KEY=
GROQ_MODEL=
GITHUB_TOKEN=
YOUTUBE_API_KEY=
```

Never expose keys to the browser: no `NEXT_PUBLIC_` prefix on any of them.

## Reference project (inspiration only)

A classmate's site solves a similar problem. Study it to understand the concepts.

- Live site: https://rayen12348.github.io/ghir-a9ra-barka/
- Repo: https://github.com/Rayen12348/ghir-a9ra-barka
- Screenshots: `docs/reference/` (if present)

Ideas worth learning from:
- one folder per subject, with the type (course, TD, TP, correction) read from the sub-folder name
- a force-directed graph of notes, and a launcher opened with Ctrl K
- a mini music player that keeps playing while you move between pages
- keyboard shortcuts, and a site that still opens offline

Do not copy:
- its colors, fonts and wallpaper. Ours is Paper and moss, light theme, with our own tree timer and page fold. Its **layout** (top bar, sidebar, panels, subject cards, graph) may be followed: Rayen agreed (December 2026).
- its course content. Its code may be reused, also with Rayen's agreement; credit Rayen in the site and the README.
- its hidden YouTube player. It breaks YouTube's rules, and ours must stay visible.

## Build order

1. Project skeleton: Next.js, Tailwind with the tokens above, French and English switch, `.env.example`, `.gitignore`.
2. Year choice and the timer, with subject and chapter picking using sample data.
3. Music panel.
4. Course index script, real data, and the galaxy.
5. Search panel.
6. Chatbot panel.
7. Polish: accessibility, mobile layout, empty and error states, deploy to Vercel.

After each step: run lint and build, summarize what changed in a few lines, and stop for review.

## Working agreements

- TypeScript strict. Small, readable components. No unused dependencies. Ask before adding a heavy one.
- Small commits with clear messages. Do not push without being asked.
- Add tests for the timer logic and the index script.
- No secrets in the repo, logs or screenshots.
- Do not edit anything outside this project folder (for example `~/.claude`).
- When something in this file is unclear or looks wrong, ask the user instead of guessing.

## Commands (create these as the project grows)

- `npm run dev` : local server
- `npm run build:index` : rebuild the course index
- `npm run lint` and `npm run build` : checks before every commit
- `npm test` : tests
