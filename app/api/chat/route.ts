import type { NextRequest } from "next/server";
import { afterRefusal, groqBody, modelsToTry, readRequest, type ChatError } from "@/lib/chat/chat";
import { answerStream } from "@/lib/chat/stream";
import { addressOf, createRateLimit } from "@/lib/rateLimit";

export const maxDuration = 60;

/** How long a model may take to start answering, and then the whole answer. */
const START_MS = 12_000;
const TOTAL_MS = 55_000;
const allow = createRateLimit(20, 10 * 60 * 1000);

const statuses: Record<ChatError, number> = { badQuestion: 400, tooMany: 429, missingKey: 503, busy: 503, unavailable: 502 };

function fail(error: ChatError) {
  return Response.json({ error }, { status: statuses[error], headers: { "Cache-Control": "no-store" } });
}

async function ask(body: object, key: string, signal: AbortSignal): Promise<Response> {
  const slow = new AbortController();
  const timer = setTimeout(() => slow.abort(), START_MS);
  try {
    return await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.any([signal, slow.signal]),
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: NextRequest) {
  const asked = readRequest(await request.json().catch(() => null));
  if (!asked) return fail("badQuestion");
  const key = process.env.GROQ_API_KEY;
  if (!key) return fail("missingKey");
  if (!allow(addressOf(request), Date.now())) return fail("tooMany");

  // Stops the answer when the student closes the page or presses stop.
  const signal = AbortSignal.any([request.signal, AbortSignal.timeout(TOTAL_MS)]);
  let busy = false;
  for (const model of modelsToTry(process.env.GROQ_MODEL)) {
    if (signal.aborted) break;
    try {
      const response = await ask(groqBody(model, asked.messages, asked.context), key, signal);
      if (response.ok && response.body) {
        return new Response(response.body.pipeThrough(answerStream()), {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-Chat-Model": model },
        });
      }
      await response.body?.cancel();
      const reason = afterRefusal(response.status);
      if (reason === "missingKey") return fail(reason);
      busy ||= reason === "busy";
    } catch {
      // Too slow or unreachable: the next model may do better.
    }
  }
  return fail(busy ? "busy" : "unavailable");
}
