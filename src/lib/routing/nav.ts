import type { NavGroup, NavNode, PageMeta, SourceGroup } from "./types";

const titleCollator = new Intl.Collator("zh-Hans-CN");

function sortPages(pages: PageMeta[]): PageMeta[] {
  return [...pages].sort(
    (a, b) => a.order - b.order || titleCollator.compare(a.title, b.title),
  );
}

function sortGroups(groups: SourceGroup[]): SourceGroup[] {
  return [...groups].sort(
    (a, b) =>
      a.order - b.order || titleCollator.compare(a.title, b.title),
  );
}

export function buildNavigation(
  pages: readonly PageMeta[],
  groups: readonly SourceGroup[],
): NavNode[] {
  const pagesByGroup = new Map<string, PageMeta[]>();
  const childGroups = new Map<string, SourceGroup[]>();

  for (const page of pages) {
    const list = pagesByGroup.get(page.groupId) ?? [];
    list.push(page);
    pagesByGroup.set(page.groupId, list);
  }

  for (const group of groups) {
    const list = childGroups.get(group.parentId) ?? [];
    list.push(group);
    childGroups.set(group.parentId, list);
  }

  const hasVisiblePages = (groupId: string): boolean => {
    if ((pagesByGroup.get(groupId)?.length ?? 0) > 0) {
      return true;
    }

    return (childGroups.get(groupId) ?? []).some((group) =>
      hasVisiblePages(group.id),
    );
  };

  const buildGroup = (group: SourceGroup): NavGroup | null => {
    if (!hasVisiblePages(group.id)) {
      return null;
    }

    const directPages = sortPages(pagesByGroup.get(group.id) ?? []).map(
      (page): NavNode => ({ type: "page", page }),
    );
    const nestedGroups = sortGroups(childGroups.get(group.id) ?? [])
      .map(buildGroup)
      .filter((node): node is NavGroup => node !== null);

    return {
      type: "group",
      id: group.id,
      title: group.title,
      order: group.order,
      children: [...directPages, ...nestedGroups],
    };
  };

  const rootPages = sortPages(pagesByGroup.get("") ?? []).map(
    (page): NavNode => ({ type: "page", page }),
  );
  const rootGroups = sortGroups(childGroups.get("") ?? [])
    .map(buildGroup)
    .filter((node): node is NavGroup => node !== null);

  return [...rootPages, ...rootGroups];
}

export function flattenPages(nodes: readonly NavNode[]): PageMeta[] {
  const pages: PageMeta[] = [];

  for (const node of nodes) {
    if (node.type === "page") {
      pages.push(node.page);
    } else {
      pages.push(...flattenPages(node.children));
    }
  }

  return pages;
}

/**
 * 返回包含该路径的所有祖先分组 id（自外向内），路径不存在时返回 null。
 *
 * 传入的路径通常来自 `useLocation().pathname`（百分号编码），
 * 而 `page.path` 是构建期生成的中文原值，因此先解码再比对。
 */
export function findAncestorGroupIds(
  nodes: readonly NavNode[],
  currentPath: string,
): string[] | null {
  let decoded = currentPath;

  try {
    decoded = decodeURIComponent(currentPath);
  } catch {
    /* 非法百分号编码保持原样，交由后续比对决定。 */
  }

  return findAncestorGroupIdsIn(nodes, decoded);
}

function findAncestorGroupIdsIn(
  nodes: readonly NavNode[],
  currentPath: string,
): string[] | null {
  for (const node of nodes) {
    if (node.type === "page") {
      if (node.page.path === currentPath) {
        return [];
      }
      continue;
    }

    const nested = findAncestorGroupIdsIn(node.children, currentPath);
    if (nested !== null) {
      return [node.id, ...nested];
    }
  }

  return null;
}

export function findAdjacentPages(
  nodes: readonly NavNode[],
  currentPath: string,
): { previous: PageMeta | null; next: PageMeta | null } {
  const pages = flattenPages(nodes);
  const index = pages.findIndex((page) => page.path === currentPath);

  if (index < 0) {
    return { previous: null, next: null };
  }

  return {
    previous: pages[index - 1] ?? null,
    next: pages[index + 1] ?? null,
  };
}
