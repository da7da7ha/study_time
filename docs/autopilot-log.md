# Autopilot log

## Session of 18 December 2026, started 12:21 (limit 13:11)

### Starting point

- YouTube search and the real courses, galaxy and subject pages were already done and committed.
- The pasted instructions said "subjects only in the galaxy". The floating graph with files was approved later the same day, so it stays.
- The pasted instructions also said not to start web search or the chatbot, because there were no keys. The newer request asks for both and the keys are now set, so both are built.
- `.env.local` was only checked for which names are set (yes or no). No value was read or shown.

### Done

- Checked again: a missing YouTube key gives the friendly fallback, not an error.
- Web search with Tavily: server route, 24 hour cache, limits, French and English messages.
- Chatbot with Groq: server route, streamed answers, fallback models, friendly messages.
- Both are tabs of one new panel, opened by a button in the top bar.
- No new dependency.

### Decisions

1. **One panel with two tabs**, not two panels: a phone's top bar has room for one more button only.
2. **Place of the panel.** It replaces the study options under the radio while open, and never covers the YouTube player.
3. **`GROQ_MODEL` comes first** in the order, then the list you gave. A test question was answered by `openai/gpt-oss-120b`, so your setting and your wish agree.
4. **Fallback for more than rate limits.** The next model is also tried when one is down or too slow, not only on a rate-limit error. A refused key stops at once, because the other models would refuse it too.
5. **Short memory.** Only about the last 8 messages go to Groq, and answers stop at 2,000 tokens, to stay within the free limits.
6. **The chatbot is told it knows the title of the file, not its content**, so it does not pretend to have read the PDF.
7. **Nothing is saved.** The conversation is gone when the page is reloaded.
8. **Own small Markdown reader** instead of a library. No tables or formulas.
9. `cleanQuery` moved to `lib/query.ts` and `addressOf` to `lib/rateLimit.ts`, because the routes share them.

Subject codes were already chosen in an earlier session: see `data/subject-codes.ts` to correct them.

### Not done

- Polish and deploy (step 7). Nothing was pushed.
- The 4 radio stations still wait for your playlist links.
- "Open PDF" still has no GitHub page fallback.

### Known limits

- Groq's free plan allows about 100 questions a day per model, so about 300 for everyone together.
- Students behind the same Wi-Fi may share one address, and so share the per-person limits.
- The limits are kept in memory: on Vercel each copy of the server counts on its own.
- On a short laptop screen (700 px high) the chat has little room under the radio. On other pages it has the full height when the radio is off.

### To check by hand

1. Real music: search a song with your key, play it, and change page while it plays. Open the assistant at the same time: the music must go on.
2. Open a few PDFs, small and large.
3. Ask the assistant a few questions from your real courses, in French and English. Are the answers good and short enough?
4. Do a few web searches. Are the results useful?
5. On a real phone: the galaxy (drag, pinch), and the assistant with the keyboard open.

Finished at 13:31, everything committed locally.
