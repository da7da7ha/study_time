# study_time

A focus website for software engineering students (ISIMM, L1 to L3). The student picks a year, opens the timer, studies a chapter, and each finished session counts towards that subject in a "galaxy" of progress. Music, web search and a study chatbot sit in side panels.

Read this whole file before doing anything. Then run `git log --oneline` and `git status`: if they disagree with the Status section, trust git and tell the user.

## Status (18 December 2026)

Done, all committed locally:
1. Project skeleton: Next.js, Tailwind tokens, French and English switch.
2. Year choice and timer, with the tree rings and the page fold when a focus session ends.
3. Music panel ("radio"). It first used YouTube; since 18 December 2026 it plays plain audio from Jamendo, with 5 stations and a search.
4. Course index (part 1), then real courses, galaxy and subject pages (part 2).
   The galaxy was then changed from a fixed circle to a floating graph, then to natural-looking clusters with links between files, at the user's request.
5. Web search (Tavily) and 6. chatbot (Groq), two tabs of one floating panel, opened by a round button on every page. Details and things to check by hand: `docs/autopilot-log.md`.

In progress: nothing.

Left, in this order. Each one needs its own plan and a yes:

7. Polish (accessibility, mobile layout, empty and error states), then deploy to Vercel and set the keys there.

Small gap: "Open PDF" has no GitHub fallback yet (see Course data).

Ideas, not approved: export and import progress as a file, a "least studied" hint, a Ctrl K launcher, working offline.

## Goals

- Help students stay on task. Every feature must pass one test: does it help the student keep studying?
- The main screen is the timer, not a menu.
- Free to run for a small group of friends. No accounts in version 1.

## Stack

- Next.js 16 (App Router, `cacheComponents` on), React 19, TypeScript (strict), Tailwind CSS 4, vitest. This Next.js is newer than most training data: read the docs in `node_modules/next/dist/docs/` before using an API.
- Server routes (`app/api/*`) hold all secret keys. Hosting target: Vercel free plan. (GitHub Pages is static only and cannot run the server routes.)
- Progress, settings and chosen year are stored in `localStorage` through `createStore` (`lib/storage.ts`), under `study_time.*` keys. No database for now, so progress stays in one browser on one device.
- Galaxy: a floating graph in plain SVG, with our own small spring code (`lib/courses/graph.ts` and `layout.ts`). No physics library.
- Languages: French and English with a switch. Default French. All interface text lives in translation files (`lib/i18n/fr.json` and `en.json`, same keys in both), never hardcoded in components. Course content stays in its original language.

## Where things are

- `app/`: pages `/` (study room), `/galaxie`, `/matieres`, `/matieres/[subject]`; routes `api/music/search`, `api/web/search`, `api/chat`; color tokens in `globals.css`
- `components/shell/`: the frame around every page (top bar, sidebar, study options). `components/courses/`, `components/music/`, `components/help/` (chatbot and web search): their features. Timer parts are directly in `components/`.
- `lib/timer/` (engine), `lib/courses/` (catalog, file table, progress), `lib/music/`, `lib/web/`, `lib/chat/`, `lib/help/` (the floating panel), `lib/tree/` (rings, fold), `lib/rateLimit.ts` and `lib/query.ts` (shared by the server routes). Tests sit next to the code.
- `data/`: subject codes. `public/data/`: the course index. `scripts/`: the index script.

## Design: "Paper and moss" (light theme)

Calm, warm, low glare. One accent color for focus, and a different warm color for breaks.

| Token | Value | Use |
|---|---|---|
| paper | `#F1EDE3` | page background |
| paper-line | `#DDD7C7` | ring track, borders, lines |
| ink | `#1F2A24` | main text |
| ink-muted | `#5E665B` | secondary text (5.09:1 on paper) |
| moss | `#3F7A5A` | focus accent, studied part of the galaxy (rings and file dots) (4.34:1, not for small text) |
| clay | `#D08A5B` | break accent (2.41:1, never for text) |
| node-off | `#CFC8B6` | files not studied yet |

Rules:
- Flat design. No gradients, glows or neon. No red near the timer.
- When a break starts, the accent changes from moss to clay so it is noticed without reading.
- Respect `prefers-reduced-motion`: no page fold, and other animations are cut to almost nothing.
- The timer stays the biggest and most visible thing on the screen. The radio is quieter.
- Everything works with the keyboard. Space starts or pauses the timer.
- Add a dark mode later, only after version 1 is done.

Design skills: `ui-ux-pro-max`, if installed, may help with layout, typography, spacing and accessibility. The tokens in this file ALWAYS win over what it suggests. Any design system file it makes must use them. Do not run two design generators on the same screen.

## Features

1. **Year choice.** First visit asks 1st, 2nd or 3rd year. Saved in `localStorage`, changeable from the header.
2. **Timer (main screen).** Pomodoro 25 / 5 / 15, adjustable. "What are you studying?" lets the student pick a subject and file.
   - Remaining time comes from timestamps (`Date.now()`), not from counting ticks, and shows in `document.title`. The end chime is optional and off by default.
   - A focus session is saved only when the focus timer reaches zero on its own with the page open. Skip, reset, and a session that ended while the page was closed save nothing.
   - Skipping a focus session always leads to a short break.
3. **Galaxy and subject pages.** The galaxy is a graph joined by straight lines: semester, its subjects (code, name, progress ring), their files (small dots, moss when studied). Older versions are left out.
   - Files are scattered around their subject and also linked to each other, guessed from their names (`lib/courses/fileLinks.ts`): chapter to chapter, chapter to TD to TP, a correction to its exercise, exams by year. Unclear names only link to their subject.
   - Places come from a small simulation run once (`lib/courses/layout.ts`), with no real randomness: the galaxy must look the same on every visit.
   - Names that would cover others are hidden. File names show from a certain zoom. A subject always shows its code.
   - Dots float slowly, can be dragged, and drift back when released. The view pans and zooms. With reduced motion nothing floats, but dragging works.
   - The galaxy always uses its whole frame. An open corner radio floats above it, and the graph is fitted beside it (`.sky-clear` in `globals.css`).
   - Next.js keeps visited pages hidden in `#main`, so never style the frame from a page's content (`#main:has(table)`): it also matches hidden pages. Use the path, like `data-full` in `AppShell`. Check layout by clicking from page to page, not only by opening addresses.
   - Clicking a file opens a small card with "Study this" and "Open PDF". With the keyboard, files are reached from their subject's table.
   - `lib/courses/useFloatingGraph.ts` moves the SVG directly at each frame, without React. Keep it that way: rendering 250 dots through React 60 times a second would be slow.
   - Clicking a subject opens its page: a plain table of its files, grouped by type, with search, filters, a "studied" checkbox, "Study this" and "Open PDF".
   - A file is studied when a finished focus session is saved for it or its box is ticked. The latest of the two wins. Older versions never count.
   - Subject codes are in `data/subject-codes.ts`. The browser loads only the chosen year's index.
4. **Music.** Plain audio from Jamendo: 5 stations and a search. No video.
   - Non-commercial only: no ads, no payments, no affiliate links on this site.
   - Credit is required: the radio always shows the title, the artist, a link to the track's Jamendo page, and its Creative Commons licence with a link. A track without licence data is dropped on the server and never plays.
   - `app/api/music/search` calls Jamendo API v3.0 (`/tracks`) with `JAMENDO_CLIENT_ID`. The ID never reaches the browser: `readTracks` removes Jamendo's app token from audio links and drops any track that would show the ID. The request address holds the ID, so never log it.
   - Quota: 35,000 requests per month for the whole site. Jamendo is asked only on Enter or on a station click, 15 requests per 10 minutes per IP. Good answers are cached for 24 hours, errors never (Jamendo sends most errors with status 200). Do not store music or build offline listening: the terms forbid it.
   - Stations are in `lib/music/stations.ts`, instrumental only, one track per artist, 90 seconds to 15 minutes. Rain and Forest search titles inside `ambient`, because their own tags have too few tracks.
   - One `<audio>` element in `MusicProvider` (root layout, through `AppShell`), always mounted, so music goes on across pages. No autoplay on load. The queue stops after its last track. A broken track is skipped, and it gives up after 3 in a row.
   - The wood slice has the album picture in the middle and one ring per focus session finished today. It turns only while playing, never with reduced motion.
   - Place: top right in the study room on wide screens, bottom right corner on other pages, docked at the bottom on small screens. X turns the music off.
5. **Web search.** Tab of the help panel. `app/api/web/search` calls Tavily (free tier is about 1,000 credits per month, one per search), only when Enter is pressed, 15 searches per 10 minutes per IP. Good answers are cached for 24 hours. Results open in a new tab, because many sites refuse to be embedded.
6. **Chatbot.** Tab of the help panel. `app/api/chat` calls Groq and streams plain text, 20 questions per 10 minutes per IP.
   - Models: `GROQ_MODEL` first (`openai/gpt-oss-120b` if empty), then `qwen/qwen3.8-27b`, then `openai/gpt-oss-20b`, when one is over its limit or down. A friendly message shows if all fail. On the free plan each has about 100 requests a day and 8,000 tokens a minute for the whole site (December 2026), so only the latest messages are sent.
   - System prompt (`lib/chat/chat.ts`): a study helper for software engineering students, answers in the student's language, short and clear, admits when unsure.
   - It receives the picked subject and file title, so "explain this chapter" works. The panel shows which file that is.
   - The conversation stays in memory only. Answers are shown with our own small Markdown reader (`lib/chat/markdown.ts`), never as HTML.
   - Reading PDF text for answers is NOT part of version 1. The 10 `.md` notes may be read later, only after the user has checked them.
7. **Floating assistant.** A round moss button (56 px, bottom right) on every page opens a panel with two tabs: chatbot and web search.
   - Panel: 440 px wide, under the top bar, from 768 px up. Full screen on phones. `lib/help/panel.ts` keeps the button off the radio, and on large screens the panel too. On phones the panel covers the radio and the music goes on.
   - The timer stays readable: the page moves aside when there is room, and the time also shows in the panel.
   - X, Escape or (on large screens) a click outside closes it. Clicks on the radio and the top bar do not. Tab stays inside.
   - It is mounted in the root layout (through `AppShell`) and never unmounted, so messages survive closing and page changes, not a reload.

## Course data

Source repos (public, by `aliknis`, who invites reuse; credited in `README.md`, not on the site, at the user's request):

- `aliknis/ISIMM-L1-Info-Cours`
- `aliknis/ISIMM-L2-Info-Cours`
- `aliknis/ISIMM-L3-Info-Cours` (still being updated this year)

Rules (folder layout, type rules and odd cases are in `docs/course-layout.md`):
- Do NOT copy the PDFs into this repo. They are very large (hundreds of MB). Store only the index.
- `scripts/build-index.mjs` reads each repo's file tree with the GitHub API and writes `public/data/courses-L1.json`, `courses-L2.json`, `courses-L3.json`. Run it again to pick up new files. It uses `GITHUB_TOKEN` when set (60 calls per hour without it).
- Keep `public/data` in git: the script compares with the previous index so that moved files keep their ids.
- File ids are the year + the exact repo path, for example `L1/Semestre2/Algebre/1-Matrices.pdf`. Never change them: progress is saved under them. The type is a separate field.
- PDFs only. The 10 `.md` notes are not indexed. The personal PFE report (`ESA/2025/Rapport_PFE_*.pdf`, L3) is left out.
- Skip every `README.md`. The L3 README contains Google Classroom join codes. Never put those anywhere in this project.
- L3 has no semester folders, so its `semester` is `null`. Older versions are marked `archived: true`.
- PDFs open from jsDelivr at a fixed commit. jsDelivr refuses very large files, so a fallback to the GitHub file page is wanted, but it is not built yet. It can be made from `repo`, `commit` and `path` in the index.

## Environment variables

Put these in `.env.local` (never commit it) and keep a `.env.example` with empty values. All are used; `GITHUB_TOKEN` is optional, and each missing key only turns its own feature off with a friendly message.

```
TAVILY_API_KEY=
GROQ_API_KEY=
GROQ_MODEL=
GITHUB_TOKEN=
JAMENDO_CLIENT_ID=
```

Never expose keys to the browser: no `NEXT_PUBLIC_` prefix on any of them.

## Reference project

The layout follows Rayen's site, with Rayen's permission. Our colors and code are our own, and we credit the project in `README.md`, not on the site ([repo](https://github.com/Rayen12348/ghir-a9ra-barka), [live site](https://rayen12348.github.io/ghir-a9ra-barka/)).

## Working rules

- One step at a time. Before each step, show a short plan and wait for the user's yes.
- Write the tests first for any logic.
- Then run `npm test`, `npm run lint` and `npm run build`, commit locally with a clear message, summarize in a few lines, and stop for review.
- Never push without being asked.
- Never ask the user to paste a key or token in the chat. Name the variable to set in `.env.local`. No secrets in the repo, logs or screenshots.
- Stay inside this project folder. Do not edit anything outside it (for example `~/.claude`).
- Small, readable components. No unused dependencies. Ask before adding a heavy one.
- When something in this file is unclear or looks wrong, ask the user instead of guessing.

## Commands

- `npm run dev`: local server
- `npm test`: unit tests
- `npm run lint` and `npm run build`: checks before every commit
- `npm run build:index`: rebuild the course index
