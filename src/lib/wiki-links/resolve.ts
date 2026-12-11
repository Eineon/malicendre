import type { CardAnchor, HeadingItem, PageMeta } from "../routing/types";
import { normalizeHeadingTarget } from "./syntax";

interface WikiLinkTarget {
  page: PageMeta;
  heading: HeadingItem;
  samePage: boolean;
}

type WikiLinkResolution =
  | { ok: true; target: WikiLinkTarget }
  | {
      ok: false;
      reason: "missing" | "ambiguous";
      candidates: WikiLinkTarget[];
    };

interface CardLinkTarget {
  page: PageMeta;
  card: CardAnchor;
  samePage: boolean;
}

type CardLinkResolution =
  | { ok: true; target: CardLinkTarget }
  | {
      ok: false;
      reason: "missing" | "ambiguous";
      candidates: CardLinkTarget[];
    };

interface NamedTarget<T> {
  page: PageMeta;
  item: T;
  samePage: boolean;
}

type NamedResolution<T> =
  | { ok: true; target: NamedTarget<T> }
  | {
      ok: false;
      reason: "missing" | "ambiguous";
      candidates: NamedTarget<T>[];
    };

function normalizePathname(pathname: string): string {
  let decoded = pathname;
  try {
    decoded = decodeURI(pathname);
  } catch {
    /* 保留原值，避免格式错误的 URL 让整页崩溃 */
  }

  const withoutTrailingSlash = decoded.replace(/\/+$/, "");
  return withoutTrailingSlash || "/";
}

function matchesHeading(heading: HeadingItem, target: string): boolean {
  return normalizeHeadingTarget(heading.text) === target;
}

function matchesCard(card: CardAnchor, target: string): boolean {
  return normalizeHeadingTarget(card.title) === target;
}

/**
 * 在“当前页优先、其次全站唯一匹配”的规则下查找同名目标。
 *
 * 标题链接与卡片链接共用这一套规则，构建期校验和浏览器端渲染也共用，
 * 避免两边行为不一致。
 */
function resolveNamedTarget<T>(
  pages: readonly PageMeta[],
  currentPath: string,
  rawTarget: string,
  itemsOf: (page: PageMeta) => readonly T[],
  matches: (item: T, target: string) => boolean,
): NamedResolution<T> {
  const target = normalizeHeadingTarget(rawTarget);
  const pathname = normalizePathname(currentPath);
  const currentPage = pages.find(
    (page) => normalizePathname(page.path) === pathname,
  );

  if (currentPage) {
    const local = itemsOf(currentPage).filter((item) =>
      matches(item, target),
    );

    if (local.length === 1) {
      return {
        ok: true,
        target: { page: currentPage, item: local[0], samePage: true },
      };
    }

    if (local.length > 1) {
      return {
        ok: false,
        reason: "ambiguous",
        candidates: local.map((item) => ({
          page: currentPage,
          item,
          samePage: true,
        })),
      };
    }
  }

  const candidates: NamedTarget<T>[] = [];
  for (const page of pages) {
    for (const item of itemsOf(page)) {
      if (matches(item, target)) {
        candidates.push({ page, item, samePage: false });
      }
    }
  }

  if (candidates.length === 1) {
    return { ok: true, target: candidates[0] };
  }

  return {
    ok: false,
    reason: candidates.length === 0 ? "missing" : "ambiguous",
    candidates,
  };
}

function toHeadingTarget(target: NamedTarget<HeadingItem>): WikiLinkTarget {
  return {
    page: target.page,
    heading: target.item,
    samePage: target.samePage,
  };
}

function toCardTarget(target: NamedTarget<CardAnchor>): CardLinkTarget {
  return {
    page: target.page,
    card: target.item,
    samePage: target.samePage,
  };
}

/**
 * 解析 [[#标题]]：
 * 1. 当前文件内如果恰好有一个同名标题，优先使用；
 * 2. 否则在整个站点中查找唯一的同名标题；
 * 3. 找不到或出现多个候选时返回失败。
 */
export function resolveWikiLink(
  pages: readonly PageMeta[],
  currentPath: string,
  rawTarget: string,
): WikiLinkResolution {
  const result = resolveNamedTarget(
    pages,
    currentPath,
    rawTarget,
    (page) => page.headings,
    matchesHeading,
  );

  if (result.ok) {
    return { ok: true, target: toHeadingTarget(result.target) };
  }

  return {
    ok: false,
    reason: result.reason,
    candidates: result.candidates.map(toHeadingTarget),
  };
}

/**
 * 解析 [[卡片标题]]：
 * 1. 当前文件内如果恰好有一个同名卡片，优先使用；
 * 2. 否则在整个站点中查找唯一的同名卡片；
 * 3. 找不到或出现多个候选时返回失败。
 */
export function resolveCardLink(
  pages: readonly PageMeta[],
  currentPath: string,
  rawTarget: string,
): CardLinkResolution {
  const result = resolveNamedTarget(
    pages,
    currentPath,
    rawTarget,
    (page) => page.cards,
    matchesCard,
  );

  if (result.ok) {
    return { ok: true, target: toCardTarget(result.target) };
  }

  return {
    ok: false,
    reason: result.reason,
    candidates: result.candidates.map(toCardTarget),
  };
}
