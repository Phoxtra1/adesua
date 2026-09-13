import { cleanInline } from "@/lib/contentFormat";

/**
 * Lightweight, professional renderer for learning content.
 * Renders headings, bullets and paragraphs — no raw asterisks ever shown.
 */
export function RichText({
  text,
  content,
  className = "",
}: {
  text?: string;
  /** Alias accepted by readers that pass lesson bodies as `content`. */
  content?: string;
  className?: string;
}) {
  const source = (text ?? content ?? "").toString();
  if (!source.trim()) return null;

  const blocks = source.replace(/\r\n/g, "\n").split(/\n{2,}/);

  return (
    <div className={`space-y-4 ${className}`}>
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim().length);
        if (!lines.length) return null;

        // Bullet list block
        if (lines.every((l) => /^\s*(?:[-*•]|\d+[.)])\s+/.test(l))) {
          const ordered = /^\s*\d+[.)]\s+/.test(lines[0]);
          const items = lines.map((l) => cleanInline(l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "")));
          return ordered ? (
            <ol key={bi} className="list-decimal space-y-1.5 pl-5 marker:text-[#5B3E96] marker:font-semibold">
              {items.map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ol>
          ) : (
            <ul key={bi} className="list-disc space-y-1.5 pl-5 marker:text-[#5B3E96]">
              {items.map((it, i) => (
                <li key={i}>{it}</li>
              ))}
            </ul>
          );
        }

        return (
          <div key={bi} className="space-y-2">
            {lines.map((line, li) => {
              const hash = line.match(/^\s*(#{1,4})\s+(.+?)\s*#*\s*$/);
              if (hash) {
                const level = hash[1].length;
                const content = cleanInline(hash[2]);
                return (
                  <h3
                    key={li}
                    className={`font-serif font-bold text-foreground ${
                      level <= 2 ? "text-lg mt-2" : "text-base"
                    }`}
                  >
                    {content}
                  </h3>
                );
              }
              const boldOnly = line.trim().match(/^\*\*(.+?)\*\*:?$/);
              if (boldOnly) {
                return (
                  <h4 key={li} className="font-semibold text-foreground">
                    {cleanInline(boldOnly[1])}
                  </h4>
                );
              }
              return (
                <p key={li} className="leading-relaxed">
                  {cleanInline(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
