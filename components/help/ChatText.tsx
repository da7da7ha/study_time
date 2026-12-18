import { parseBlocks, parseInline } from "@/lib/chat/markdown";

/** An answer of the chatbot. Everything becomes React text, so nothing it writes can run in the page. */
export function ChatText({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-2.5 wrap-anywhere">
      {parseBlocks(text).map((block, i) => {
        if (block.kind === "code") {
          return (
            <pre key={i} tabIndex={0} className="overflow-x-auto rounded-lg border border-node-off p-2.5 text-xs leading-relaxed">
              <code>{block.text}</code>
            </pre>
          );
        }
        if (block.kind === "list") {
          const items = block.items.map((item, j) => (
            <li key={j} className="pl-0.5 whitespace-pre-line">
              <Line text={item} />
            </li>
          ));
          return block.ordered ? (
            <ol key={i} start={block.start} className="flex list-decimal flex-col gap-1 pl-5">{items}</ol>
          ) : (
            <ul key={i} className="flex list-disc flex-col gap-1 pl-5">{items}</ul>
          );
        }
        return (
          <p key={i} className={`whitespace-pre-line ${block.kind === "title" ? "font-semibold" : ""}`}>
            <Line text={block.text} />
          </p>
        );
      })}
    </div>
  );
}

function Line({ text }: { text: string }) {
  return parseInline(text).map((part, i) =>
    part.kind === "bold" ? (
      <strong key={i} className="font-semibold">{part.text}</strong>
    ) : part.kind === "code" ? (
      <code key={i} className="rounded bg-paper-line px-1 text-[0.9em]">{part.text}</code>
    ) : (
      part.text
    ),
  );
}
