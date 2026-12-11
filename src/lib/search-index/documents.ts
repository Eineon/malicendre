import type { ScannedPage } from "../routing/scan";

export interface SearchDocument {
  id: string;
  path: string;
  title: string;
  description: string;
  group: string;
  text: string;
}

export function createSearchDocuments(
  pages: readonly ScannedPage[],
): SearchDocument[] {
  return pages.map((page) => ({
    id: page.id,
    path: page.path,
    title: page.title,
    description: page.description,
    group: page.groupTitle || "规则书",
    text: page.text,
  }));
}
