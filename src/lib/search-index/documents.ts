import type { ScannedPage } from "../routing/scan";
import type { SearchDocument } from "./types";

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
