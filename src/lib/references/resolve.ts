import type {
  HeadingItem,
  PageMeta,
  ReferenceAnchor,
  ReferenceTargetKind,
} from "../routing/types";
import { normalizeReferenceTarget } from "./syntax";

/** 一个可跳转的交叉引用候选项。 */
export interface ReferenceCandidate {
  page: PageMeta;
  id: string;
  /** 页面、目录与选择器里使用的显示名 */
  title: string;
  /** 含末尾半角括号后缀的完整原名，用于精确引用 */
  anchorText: string;
  kind: ReferenceTargetKind;
  order: number;
  /** 从页面标题到该目标的面包屑路径（只含显示名） */
  path: string[];
}

function normalizePathname(pathname: string): string {
  let decoded = pathname;
  try {
    decoded = decodeURI(pathname);
  } catch {
    /* 保留原值，避免格式错误的 URL 让整页崩溃 */
  }

  return decoded.replace(/\/+$/, "") || "/";
}

function headingTrail(
  headings: readonly HeadingItem[],
  stop: (heading: HeadingItem) => boolean,
): HeadingItem[] {
  const trail: HeadingItem[] = [];

  for (const heading of headings) {
    if (stop(heading)) {
      break;
    }
    while (
      trail.length > 0 &&
      trail[trail.length - 1].depth >= heading.depth
    ) {
      trail.pop();
    }
    trail.push(heading);
  }

  return trail;
}

function headingBreadcrumb(page: PageMeta, target: HeadingItem): string[] {
  const ancestors = headingTrail(
    page.headings,
    (heading) => heading.id === target.id,
  );
  // headingTrail 在目标处直接停止，还需按目标层级关闭上一分支。
  while (
    ancestors.length > 0 &&
    ancestors[ancestors.length - 1].depth >= target.depth
  ) {
    ancestors.pop();
  }
  return [page.title, ...ancestors.map((item) => item.text), target.text];
}

function anchorBreadcrumb(page: PageMeta, anchor: ReferenceAnchor): string[] {
  // 页面标题锚点位于正文所有标题之前。
  if (anchor.order <= 0) {
    return [page.title];
  }

  const ancestors = headingTrail(
    page.headings,
    (heading) => heading.order >= anchor.order,
  );
  return [page.title, ...ancestors.map((item) => item.text), anchor.title];
}

function matchesTarget(
  title: string,
  anchorText: string,
  normalizedTarget: string,
): boolean {
  return (
    normalizeReferenceTarget(title) === normalizedTarget ||
    normalizeReferenceTarget(anchorText) === normalizedTarget
  );
}

/**
 * 收集站内引用的全部候选目标（正文标题与各类容器/页标题锚点统一检索）。
 *
 * - 匹配显示名或完整原名（含末尾半角括号后缀）；
 * - 当前页候选永远排在最前，其余按页面顺序与源文件行号排序；
 * - 0 个 = 断链；1 个 = 直接跳转；多个 = 由 UI 弹出选择器。
 */
export function resolveReferenceCandidates(
  pages: readonly PageMeta[],
  currentPath: string,
  rawTarget: string,
): ReferenceCandidate[] {
  const target = normalizeReferenceTarget(rawTarget);
  if (!target) {
    return [];
  }

  const current = normalizePathname(currentPath);
  const currentPages: PageMeta[] = [];
  const otherPages: PageMeta[] = [];
  for (const page of pages) {
    (normalizePathname(page.path) === current ? currentPages : otherPages).push(
      page,
    );
  }

  const results: ReferenceCandidate[] = [];

  for (const page of [...currentPages, ...otherPages]) {
    const local: ReferenceCandidate[] = [];

    for (const heading of page.headings) {
      if (!matchesTarget(heading.text, heading.anchorText, target)) {
        continue;
      }
      local.push({
        page,
        id: heading.id,
        title: heading.text,
        anchorText: heading.anchorText,
        kind: "heading",
        order: heading.order,
        path: headingBreadcrumb(page, heading),
      });
    }

    for (const anchor of page.anchors) {
      const matchesExplicit =
        anchor.explicitAnchor !== undefined &&
        normalizeReferenceTarget(anchor.explicitAnchor) === target;
      if (
        !matchesExplicit &&
        !matchesTarget(anchor.title, anchor.anchorText, target)
      ) {
        continue;
      }
      local.push({
        page,
        id: anchor.id,
        title: anchor.title,
        anchorText: anchor.anchorText,
        kind: anchor.kind,
        order: anchor.order,
        path: anchorBreadcrumb(page, anchor),
      });
    }

    local.sort((left, right) => left.order - right.order);
    results.push(...local);
  }

  return results;
}
