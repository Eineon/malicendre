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

/**
 * 从页面元数据 + 文件夹元数据生成可递归渲染的侧边栏树。
 */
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

/**
 * 按侧边栏顺序展开所有页面，用于上一页/下一页与路由查找。
 */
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
