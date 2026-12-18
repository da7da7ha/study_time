import { describe, expect, it } from "vitest";
import { answerStream } from "./stream";

const chunk = (delta: object) => `data: ${JSON.stringify({ choices: [{ delta }] })}\n\n`;

function source(...parts: (string | Uint8Array)[]) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const part of parts) controller.enqueue(typeof part === "string" ? new TextEncoder().encode(part) : part);
      controller.close();
    },
  });
}

const read = (stream: ReadableStream<Uint8Array>) => new Response(stream).text();

describe("answerStream", () => {
  it("keeps the text of the answer only, not the thinking", async () => {
    const stream = source(chunk({ role: "assistant" }), chunk({ reasoning: "hmm" }), chunk({ content: "Bon" }), chunk({ content: "jour" }), "data: [DONE]\n\n");
    expect(await read(stream.pipeThrough(answerStream()))).toBe("Bonjour");
  });

  it("handles events and letters cut in the middle", async () => {
    const bytes = new TextEncoder().encode(chunk({ content: "été" }) + "data: [DONE]\n\n");
    const parts = Array.from(bytes, (byte) => new Uint8Array([byte]));
    expect(await read(source(...parts).pipeThrough(answerStream()))).toBe("été");
  });

  it("fails when Groq reports an error or stops before the end", async () => {
    await expect(read(source(chunk({ content: "a" }), 'data: {"error":{"message":"x"}}\n\n').pipeThrough(answerStream()))).rejects.toThrow();
    await expect(read(source(chunk({ content: "a" })).pipeThrough(answerStream()))).rejects.toThrow();
  });
});
