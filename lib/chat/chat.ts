export const MAX_QUESTION = 2000;
// The free plan counts about 8,000 tokens a minute for each model, questions and answers together.
const MAX_MESSAGES = 8;
const MAX_HISTORY = 8000;
const MAX_ANSWER_TOKENS = 2000;

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatContext = { subject: string; file: string };
export type ChatError = "badQuestion" | "missingKey" | "tooMany" | "busy" | "unavailable";

const FIRST_MODEL = "openai/gpt-oss-120b";
const FALLBACKS = ["qwen/qwen3.8-27b", "openai/gpt-oss-20b"];

export function modelsToTry(preferred: string | undefined): string[] {
  return [...new Set([preferred?.trim() || FIRST_MODEL, FIRST_MODEL, ...FALLBACKS])];
}

const line = (value: string) => value.replace(/\s+/g, " ").trim().slice(0, 200);

function readContext(raw: unknown): ChatContext | null {
  const { subject, file } = (raw ?? {}) as Record<string, unknown>;
  return typeof subject === "string" && typeof file === "string" ? { subject: line(subject), file: line(file) } : null;
}

/** Checks what the browser sent. Null when it is not a conversation ending with a question. */
export function readRequest(body: unknown): { messages: ChatMessage[]; context: ChatContext | null } | null {
  const { messages: raw, context } = (body ?? {}) as Record<string, unknown>;
  if (!Array.isArray(raw)) return null;
  const all: ChatMessage[] = [];
  for (const message of raw) {
    if ((message?.role !== "user" && message?.role !== "assistant") || typeof message.content !== "string") return null;
    all.push({ role: message.role, content: message.content.trim() });
  }
  const question = all.at(-1);
  if (question?.role !== "user" || !question.content || question.content.length > MAX_QUESTION) return null;

  const messages = [question];
  let room = MAX_HISTORY - question.content.length;
  for (const message of all.slice(0, -1).reverse()) {
    room -= message.content.length;
    if (room < 0 || messages.length === MAX_MESSAGES) break;
    messages.unshift(message);
  }
  while (messages[0].role !== "user") messages.shift();
  return { messages, context: readContext(context) };
}

export function systemPrompt(context: ChatContext | null): string {
  const lines = [
    "You are a study helper for software engineering students at ISIMM, a university in Tunisia.",
    "Answer in the language of the student's last message. Be short and clear, and give a small example when it helps.",
    "If you are not sure, say so. Never invent facts, sources or links.",
    "For exercises, guide the student step by step rather than only giving the result.",
    "Format with short paragraphs, simple lists, **bold** and fenced code blocks only. No tables and no LaTeX: write formulas as plain text.",
  ];
  if (context) {
    lines.push(
      `The student is currently studying the file ${JSON.stringify(context.file)} of the subject ${JSON.stringify(context.subject)}. "This chapter" means that file.`,
      "You only know its title, not its content. Explain the topic in general, and say so if the student asks about exact content.",
    );
  }
  return lines.join("\n");
}

export function groqBody(model: string, messages: ChatMessage[], context: ChatContext | null) {
  const thinking = model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : model.startsWith("qwen/") ? { reasoning_effort: "none" } : {};
  return {
    model,
    stream: true,
    max_completion_tokens: MAX_ANSWER_TOKENS,
    messages: [{ role: "system", content: systemPrompt(context) }, ...messages],
    ...thinking,
  };
}

/** Why a model said no. Only a refused key makes trying another model useless. */
export function afterRefusal(status: number): "missingKey" | "busy" | "unavailable" {
  if (status === 401 || status === 403) return "missingKey";
  return status === 429 || status === 413 ? "busy" : "unavailable";
}
