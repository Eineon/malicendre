export interface SnippetParts {
  before: string;
  match: string;
  after: string;
}

const CONTEXT_CHARS = 44;
const FALLBACK_CHARS = 96;

export function buildSnippet(text: string, terms: readonly string[]): SnippetParts {
  const normalized = text.replace(/\s+/g, " ").trim();
  const lower = normalized.toLowerCase();

  let matchIndex = -1;
  let matchedTerm = "";

  for (const term of terms) {
    const candidate = term.trim();
    if (!candidate) {
      continue;
    }

    const index = lower.indexOf(candidate.toLowerCase());
    if (index >= 0 && (matchIndex < 0 || index < matchIndex)) {
      matchIndex = index;
      matchedTerm = candidate;
    }
  }

  if (matchIndex < 0 || !matchedTerm) {
    return {
      before: normalized.slice(0, FALLBACK_CHARS),
      match: "",
      after: normalized.length > FALLBACK_CHARS ? "…" : "",
    };
  }

  const start = Math.max(0, matchIndex - CONTEXT_CHARS);
  const end = Math.min(
    normalized.length,
    matchIndex + matchedTerm.length + CONTEXT_CHARS,
  );

  return {
    before: `${start > 0 ? "…" : ""}${normalized.slice(start, matchIndex)}`,
    match: normalized.slice(matchIndex, matchIndex + matchedTerm.length),
    after: `${normalized.slice(matchIndex + matchedTerm.length, end)}${
      end < normalized.length ? "…" : ""
    }`,
  };
}
