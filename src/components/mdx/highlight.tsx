import type { ReactNode } from "react";

/** 按关键字切分纯文本并用 `<mark>` 高亮命中片段，保留原文大小写。 */
export function highlightText(text: string, query?: string): ReactNode {
  const needle = query?.trim();
  if (!needle) {
    return text;
  }

  const lowerText = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const parts: ReactNode[] = [];
  let cursor = 0;
  let matchIndex = lowerText.indexOf(lowerNeedle, cursor);
  let key = 0;

  while (matchIndex !== -1) {
    if (matchIndex > cursor) {
      parts.push(text.slice(cursor, matchIndex));
    }

    parts.push(
      <mark className="data-table-mark" key={`highlight-${key}`}>
        {text.slice(matchIndex, matchIndex + needle.length)}
      </mark>,
    );
    key += 1;
    cursor = matchIndex + needle.length;
    matchIndex = lowerText.indexOf(lowerNeedle, cursor);
  }

  if (parts.length === 0) {
    return text;
  }

  if (cursor < text.length) {
    parts.push(text.slice(cursor));
  }

  return parts;
}
