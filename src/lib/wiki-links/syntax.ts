const WIKI_LINK = /\[\[#([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/g;
const CARD_LINK =
  /\[\[(?!pf:|#)([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/gi;
const HUIJI_LINK = /\[\[pf:([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/gi;

export type WikiLinkKind = "heading" | "card";

export interface WikiLinkOccurrence {
  kind: WikiLinkKind;
  /** 去掉首尾空白后的目标标题文本 */
  target: string;
  /** 自定义显示文字；没有别名时为 undefined */
  label?: string;
  /** 在父文本节点中的起始位置 */
  index: number;
  /** 完整原始语法，例如 [[#动作]] 或 [[破坏之爪]] */
  raw: string;
}

export interface HuijiWikiLinkOccurrence {
  /** 灰机 Wiki 词条名 */
  keyword: string;
  /** 自定义显示文本；没有别名时为 undefined */
  label?: string;
  /** 在父文本节点中的起始位置 */
  index: number;
  /** 完整原始语法 */
  raw: string;
}

export function normalizeHeadingTarget(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

export function findWikiLinks(text: string): WikiLinkOccurrence[] {
  const links: WikiLinkOccurrence[] = [];
  const pattern = new RegExp(WIKI_LINK.source, "g");

  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const target = normalizeHeadingTarget(match[1] ?? "");
    if (!target) {
      continue;
    }

    links.push({
      kind: "heading",
      target,
      label: match[2]?.trim() || undefined,
      index: match.index ?? 0,
      raw,
    });
  }

  return links;
}

export function findCardLinks(text: string): WikiLinkOccurrence[] {
  const links: WikiLinkOccurrence[] = [];
  const pattern = new RegExp(CARD_LINK.source, "gi");

  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const target = normalizeHeadingTarget(match[1] ?? "");
    if (!target) {
      continue;
    }

    links.push({
      kind: "card",
      target,
      label: match[2]?.trim() || undefined,
      index: match.index ?? 0,
      raw,
    });
  }

  return links;
}

/** 同一段文本中的标题链接与卡片链接，按出现位置排序。 */
export function findAllWikiLinks(text: string): WikiLinkOccurrence[] {
  return [...findWikiLinks(text), ...findCardLinks(text)].sort(
    (left, right) => left.index - right.index,
  );
}

export function findHuijiWikiLinks(
  text: string,
): HuijiWikiLinkOccurrence[] {
  const links: HuijiWikiLinkOccurrence[] = [];
  const pattern = new RegExp(HUIJI_LINK.source, "gi");

  for (const match of text.matchAll(pattern)) {
    const raw = match[0];
    const keyword = normalizeHeadingTarget(match[1] ?? "");
    if (!keyword) {
      continue;
    }

    const label = match[2]?.trim();

    links.push({
      keyword,
      label: label || undefined,
      index: match.index ?? 0,
      raw,
    });
  }

  return links;
}

/**
 * 搜索文本中把 [[#标题|别名]] 替换为可读文字（优先别名）。
 */
export function stripWikiHeadingLinks(text: string): string {
  return text.replace(
    /\[\[#([^\]\n|]+)(?:\|([^\]\n]*))?\]\]/g,
    (_match, target: string, label?: string) =>
      label?.trim() || target.trim(),
  );
}

/**
 * 搜索文本中把 [[卡片标题|别名]] 替换为可读文字（优先别名）。
 */
export function stripWikiCardLinks(text: string): string {
  return text.replace(
    CARD_LINK,
    (_match, target: string, label?: string) =>
      label?.trim() || target.trim(),
  );
}

/**
 * 搜索文本中把 [[pf:关键词|显示文本]] 替换为可读文字。
 */
export function stripHuijiWikiLinks(text: string): string {
  return text.replace(
    HUIJI_LINK,
    (_match, rawKeyword: string, rawLabel?: string) => {
      const keyword = rawKeyword.trim();
      return rawLabel?.trim() || keyword;
    },
  );
}
