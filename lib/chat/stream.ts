type Event = { error?: unknown; choices?: { delta?: { content?: unknown } }[] };

/** Turns Groq's event stream into the plain text of the answer. Breaks off if the answer is not complete. */
export function answerStream(): TransformStream<Uint8Array, Uint8Array> {
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let rest = "";
  let done = false;

  return new TransformStream({
    transform(bytes, controller) {
      const lines = (rest + decoder.decode(bytes, { stream: true })).split("\n");
      rest = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const data = line.slice(5).trim();
        if (data === "[DONE]") {
          done = true;
          continue;
        }
        const event = JSON.parse(data) as Event;
        if (event.error) throw new Error("The answer was interrupted");
        const content = event.choices?.[0]?.delta?.content;
        if (typeof content === "string" && content) controller.enqueue(encoder.encode(content));
      }
    },
    flush() {
      if (!done) throw new Error("The answer was cut");
    },
  });
}
