export type Block =
  | { kind: "text" | "title" | "code"; text: string }
  | { kind: "list"; ordered: boolean; start: number; items: string[] };
export type Inline = { kind: "plain" | "bold" | "code"; text: string };

/** The little Markdown the chatbot is told to use. Anything else stays as plain text. */
export function parseBlocks(source: string): Block[] {
  const blocks: Block[] = [];
  let open: Block | null = null;
  let code: string[] | null = null;
  const add = (block: Block) => {
    blocks.push(block);
    open = block;
  };

  for (const line of source.split("\n")) {
    if (/^\s*```/.test(line)) {
      if (code) {
        add({ kind: "code", text: code.join("\n") });
        code = null;
      } else code = [];
      open = null;
      continue;
    }
    if (code) {
      code.push(line);
      continue;
    }
    if (!line.trim()) {
      // A list may have empty lines between its items.
      if (open && (open as Block).kind !== "list") open = null;
      continue;
    }
    const title = /^#{1,6}\s+(.*)/.exec(line);
    const item = /^\s*(?:[-*•]|(\d+)[.)])\s+(.*)/.exec(line);
    const last = open as Block | null;
    if (title) {
      add({ kind: "title", text: title[1] });
      open = null;
    } else if (item) {
      const ordered = item[1] !== undefined;
      if (last?.kind === "list" && last.ordered === ordered) last.items.push(item[2]);
      else add({ kind: "list", ordered, start: ordered ? Number(item[1]) : 1, items: [item[2]] });
    } else if (last?.kind === "list" && /^\s/.test(line)) {
      last.items[last.items.length - 1] += `\n${line.trim()}`;
    } else if (last?.kind === "text") {
      last.text += `\n${line}`;
    } else add({ kind: "text", text: line });
  }
  if (code) blocks.push({ kind: "code", text: code.join("\n") });
  return blocks;
}

export function parseInline(text: string): Inline[] {
  return text
    .split(/(`[^`]+`|\*\*(?=\S)[^*]+(?<=\S)\*\*)/)
    .filter(Boolean)
    .map((part) =>
      part.length > 2 && part.startsWith("`") && part.endsWith("`")
        ? { kind: "code", text: part.slice(1, -1) }
        : part.length > 4 && part.startsWith("**") && part.endsWith("**")
          ? { kind: "bold", text: part.slice(2, -2) }
          : { kind: "plain", text: part },
    );
}
