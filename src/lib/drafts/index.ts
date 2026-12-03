/**
 * 草稿过滤的唯一入口。
 *
 * 开发模式保留草稿以便预览；任何生产构建都会在生成路由、侧边栏、
 * 搜索索引和上一页/下一页之前调用这里，把草稿页整体排除。
 */
export type BuildMode = "development" | "production";

export function isPageVisible(
  page: Pick<{ draft: boolean }, "draft">,
  mode: BuildMode,
): boolean {
  return mode === "development" || !page.draft;
}

export function filterVisiblePages<T extends { draft: boolean }>(
  pages: readonly T[],
  mode: BuildMode,
): T[] {
  if (mode === "development") {
    return [...pages];
  }

  return pages.filter((page) => isPageVisible(page, mode));
}
