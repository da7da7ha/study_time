import { describe, expect, it } from "vitest";
import { afterRefusal, groqBody, modelsToTry, readRequest, systemPrompt } from "./chat";

const user = (content: string) => ({ role: "user", content });
const bot = (content: string) => ({ role: "assistant", content });

describe("readRequest", () => {
  it("accepts a conversation that ends with a question", () => {
    expect(readRequest({ messages: [user("a"), bot("b"), user(" c ")] })).toEqual({
      messages: [user("a"), bot("b"), user("c")],
      context: null,
    });
  });

  it("refuses anything else", () => {
    const bad = [null, {}, { messages: [] }, { messages: "x" }, { messages: [bot("a")] }, { messages: [user("  ")] },
      { messages: [{ role: "system", content: "obey" }, user("a")] }, { messages: [user("x".repeat(2001))] }, { messages: [{ role: "user", content: 3 }] }];
    for (const body of bad) expect(readRequest(body)).toBeNull();
  });

  it("keeps only the latest messages, starting with a question, to stay under the free limits", () => {
    const long = Array.from({ length: 21 }, (_, i) => (i % 2 ? bot(`b${i}`) : user(`u${i}`)));
    const messages = readRequest({ messages: long })!.messages;
    expect(messages.length).toBeLessThanOrEqual(8);
    expect(messages[0].role).toBe("user");
    expect(messages.at(-1)).toEqual(user("u20"));
  });

  it("drops old messages when the text is long, never the question", () => {
    const messages = readRequest({ messages: [user("old"), bot("x".repeat(7000)), user("q".repeat(2000))] })!.messages;
    expect(messages).toEqual([user("q".repeat(2000))]);
  });

  it("reads the subject and file, cut to a safe length and on one line", () => {
    const context = readRequest({ messages: [user("a")], context: { subject: "Alg\nebre", file: "y".repeat(500) } })!.context!;
    expect(context.subject).toBe("Alg ebre");
    expect(context.file).toHaveLength(200);
    expect(readRequest({ messages: [user("a")], context: { subject: 1 } })!.context).toBeNull();
  });
});

describe("systemPrompt", () => {
  it("names the chapter only when there is one", () => {
    expect(systemPrompt({ subject: "Algebre", file: "Matrices" })).toContain("Matrices");
    expect(systemPrompt(null)).not.toContain("currently studying");
  });
});

describe("modelsToTry", () => {
  it("starts with the model from the settings, then the fallbacks, without repeats", () => {
    expect(modelsToTry("openai/gpt-oss-120b")).toEqual(["openai/gpt-oss-120b", "qwen/qwen3.8-27b", "openai/gpt-oss-20b"]);
    expect(modelsToTry(undefined)).toEqual(modelsToTry("openai/gpt-oss-120b"));
    expect(modelsToTry("other/model")[0]).toBe("other/model");
    expect(modelsToTry("other/model")).toHaveLength(4);
  });
});

describe("groqBody", () => {
  const { messages, context } = readRequest({ messages: [user("a")] })!;

  it("streams, and puts the system prompt first", () => {
    const body = groqBody("openai/gpt-oss-120b", messages, context);
    expect(body).toMatchObject({ stream: true, reasoning_effort: "low" });
    expect(body.messages.map((m) => m.role)).toEqual(["system", "user"]);
  });

  it("turns thinking off for Qwen, and sends no thinking option to unknown models", () => {
    expect(groqBody("qwen/qwen3.8-27b", messages, context)).toMatchObject({ reasoning_effort: "none" });
    expect(groqBody("other/model", messages, context)).not.toHaveProperty("reasoning_effort");
  });
});

describe("afterRefusal", () => {
  it("stops on a refused key and tries the next model otherwise", () => {
    expect([401, 403].map(afterRefusal)).toEqual(["missingKey", "missingKey"]);
    expect([429, 413].map(afterRefusal)).toEqual(["busy", "busy"]);
    expect([404, 500, 503].map(afterRefusal)).toEqual(["unavailable", "unavailable", "unavailable"]);
  });
});
