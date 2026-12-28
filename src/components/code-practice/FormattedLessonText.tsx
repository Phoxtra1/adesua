import type { ReactNode } from "react";

function renderInline(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*\s](?:[^*\n]*?[^*\s])?\*|`[^`]+`)/g);

  return parts.filter((part) => part.length > 0).map((part, index) => {
    const key = keyPrefix + "-" + index;

    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={key} className="font-semibold text-inherit">{renderInline(part.slice(2, -2), key)}</strong>;
    }

    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    }

    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code key={key} className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-[0.92em] text-[#56358e] dark:bg-slate-800 dark:text-purple-200">
          {part.slice(1, -1)}
        </code>
      );
    }

    return <span key={key}>{part}</span>;
  });
}

export function FormattedLessonText({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  const lines = children.replace(/\r\n/g, "\n").split("\n");

  return (
    <div className={className}>
      {lines.map((line, index) => {
        const trimmed = line.trim();

        if (!trimmed) return <div key={"space-" + index} className="h-2" />;

        const bullet = trimmed.match(/^[-•]\s+(.+)$/);
        if (bullet) {
          return (
            <div key={"bullet-" + index} className="flex items-start gap-2">
              <span className="mt-[0.55em] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
              <span>{renderInline(bullet[1], "bullet-" + index)}</span>
            </div>
          );
        }

        return <p key={"line-" + index}>{renderInline(trimmed, "line-" + index)}</p>;
      })}
    </div>
  );
}
