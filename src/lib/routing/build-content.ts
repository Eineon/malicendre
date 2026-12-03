import { filterVisiblePages, type BuildMode } from "../drafts";
import { createSearchDocuments } from "../search-index/documents";
import type { SearchDocument } from "../search-index/types";
import { validateWikiLinks } from "../wiki-links/validate";
import { buildNavigation } from "./nav";
import { scanSource, toPageMeta } from "./scan";
import type { NavNode, PageMeta } from "./types";

export interface ContentModel {
  pages: PageMeta[];
  nav: NavNode[];
  searchDocuments: SearchDocument[];
}

/**
 * 构建期内容模型的唯一入口。
 *
 * 草稿过滤在这里执行一次，随后的侧边栏、路由、搜索和翻页全部使用
 * 过滤后的结果。生产构建不会为草稿页生成组件导入。
 */
export function buildContentModel(
  projectRoot: string,
  mode: BuildMode,
): ContentModel {
  const scan = scanSource(projectRoot);
  const visiblePages = filterVisiblePages(scan.pages, mode);
  const pages = visiblePages.map(toPageMeta);
  const nav = buildNavigation(pages, scan.groups);
  const searchDocuments = createSearchDocuments(visiblePages);

  validateWikiLinks(visiblePages, mode);

  if (mode === "production" && pages.some((page) => page.draft)) {
    throw new Error("草稿过滤失败：生产内容模型中仍存在 draft 页面。");
  }

  return {
    pages,
    nav,
    searchDocuments,
  };
}
