import type {
  CardAnchor,
  HeadingItem,
  PageMeta,
} from "../routing/types";
import { normalizeHeadingTarget } from "./syntax";

export interface WikiLinkTarget {
  page: PageMeta;
  heading: HeadingItem;
  samePage: boolean;
}

export type WikiLinkResolution =
  | { ok: true; target: WikiLinkTarget }
  | {
      ok: false;
      reason: "missing" | "ambiguous";
      candidates: WikiLinkTarget[];
    };

export function normalizePathname(pathname: string): string {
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

/**
 * 解析 [[#标题]]：
 * 1. 当前文件内如果恰好有一个同名标题，优先使用；
 * 2. 否则在整个站点中查找唯一的同名标题；
 * 3. 找不到或出现多个候选时返回失败。
 *
 * 构建期校验和浏览器端渲染共用同一套规则，避免两边行为不一致。
 */
export function resolveWikiLink(
  pages: readonly PageMeta[],
  currentPath: string,
  rawTarget: string,
): WikiLinkResolution {
  const target = normalizeHeadingTarget(rawTarget);
  const pathname = normalizePathname(currentPath);
  const currentPage = pages.find(
    (page) => normalizePathname(page.path) === pathname,
  );

  if (currentPage) {
    const local = currentPage.headings.filter((heading) =>
      matchesHeading(heading, target),
    );

    if (local.length === 1) {
      return {
        ok: true,
        target: {
          page: currentPage,
          heading: local[0],
          samePage: true,
        },
      };
    }

    if (local.length > 1) {
      return {
        ok: false,
        reason: "ambiguous",
        candidates: local.map((heading) => ({
          page: currentPage,
          heading,
          samePage: true,
        })),
      };
    }
  }

  const candidates: WikiLinkTarget[] = [];
  for (const page of pages) {
    for (const heading of page.headings) {
      if (matchesHeading(heading, target)) {
        candidates.push({ page, heading, samePage: false });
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

export interface CardLinkTarget {
  page: PageMeta;
  card: CardAnchor;
  samePage: boolean;
}

export type CardLinkResolution =
  | { ok: true; target: CardLinkTarget }
  | {
      ok: false;
      reason: "missing" | "ambiguous";
      candidates: CardLinkTarget[];
    };

function matchesCard(card: CardAnchor, target: string): boolean {
  return normalizeHeadingTarget(card.title) === target;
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
  const target = normalizeHeadingTarget(rawTarget);
  const pathname = normalizePathname(currentPath);
  const currentPage = pages.find(
    (page) => normalizePathname(page.path) === pathname,
  );

  if (currentPage) {
    const local = currentPage.cards.filter((card) =>
      matchesCard(card, target),
    );

    if (local.length === 1) {
      return {
        ok: true,
        target: {
          page: currentPage,
          card: local[0],
          samePage: true,
        },
      };
    }

    if (local.length > 1) {
      return {
        ok: false,
        reason: "ambiguous",
        candidates: local.map((card) => ({
          page: currentPage,
          card,
          samePage: true,
        })),
      };
    }
  }

  const candidates: CardLinkTarget[] = [];
  for (const page of pages) {
    for (const card of page.cards) {
      if (matchesCard(card, target)) {
        candidates.push({ page, card, samePage: false });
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
