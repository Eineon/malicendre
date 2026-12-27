const REFERENCE_LINK =
  /\[\[(?!pf(?:\d+)?:|dnd3:)(#)?([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/gi;
const HUIJI_LINK =
  /\[\[(pf1|pf2|dnd3):([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/gi;

export type HuijiWikiEdition = "pf1" | "pf2" | "dnd3";

export interface ReferenceLinkOccurrence {
  target: string;
  label?: string;
  index: number;
  raw: string;
}

export interface HuijiWikiLinkOccurrence {
  edition: HuijiWikiEdition;
  keyword: string;
  label?: string;
  index: number;
  raw: string;
}

export function normalizeReferenceTarget(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** 匹配站内引用 `[[#名称]]` 及省略 `#` 的 `[[名称]]`（跳过 `pf*:` / `dnd3:` 外链）。 */
export function findReferenceLinks(text: string): ReferenceLinkOccurrence[] {
  const links: ReferenceLinkOccurrence[] = [];
  const pattern = new RegExp(REFERENCE_LINK.source, "gi");

  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const target = normalizeReferenceTarget(match[2] ?? "");
    if (!target) {
      continue;
    }

    links.push({
      target,
      label: match[3]?.trim() || undefined,
      index: match.index ?? 0,
      raw,
    });
  }

  return links;
}

export function findHuijiWikiLinks(
  text: string,
): HuijiWikiLinkOccurrence[] {
  const links: HuijiWikiLinkOccurrence[] = [];
  const pattern = new RegExp(HUIJI_LINK.source, "gi");

  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const edition = (match[1] ?? "pf1").toLowerCase() as HuijiWikiEdition;
    const keyword = normalizeReferenceTarget(match[2] ?? "");
    if (!keyword) {
      continue;
    }

    const label = match[3]?.trim();

    links.push({
      edition,
      keyword,
      label: label || undefined,
      index: match.index ?? 0,
      raw,
    });
  }

  return links;
}

export function stripReferenceLinks(text: string): string {
  return text.replace(
    REFERENCE_LINK,
    (match, _hash: string | undefined, target: string, label?: string) => {
      const replacement = label?.trim() || target.trim();
      return replacement || match;
    },
  );
}

export function stripHuijiWikiLinks(text: string): string {
  return text.replace(
    HUIJI_LINK,
    (
      _match,
      _edition: string,
      rawKeyword: string,
      rawLabel?: string,
    ) => {
      const keyword = rawKeyword.trim();
      return rawLabel?.trim() || keyword;
    },
  );
}
