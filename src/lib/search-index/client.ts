import MiniSearch, { type SearchResult } from "minisearch";
import { documents } from "virtual:malicendre-search-index";
import type { SearchDocument } from "./documents";

const segmenter = new Intl.Segmenter("zh", { granularity: "word" });

/**
 * MiniSearch 显式中文分词器。
 *
 * 使用 Intl.Segmenter 的 word 粒度，过滤空白与纯标点，避免把
 * 中文标点写入倒排索引。查询与建索引使用同一个函数。
 */
export function tokenize(text: string): string[] {
  return Array.from(segmenter.segment(text))
    .map((segment) => segment.segment)
    .filter((token) => token.trim().length > 0 && /[\p{L}\p{N}]/u.test(token));
}

const searchEngine = new MiniSearch<SearchDocument>({
  idField: "id",
  fields: ["title", "description", "text"],
  storeFields: ["title", "path", "group", "description", "text"],
  tokenize,
  searchOptions: {
    boost: {
      title: 4,
      description: 2,
      text: 1,
    },
    prefix: true,
    combineWith: "AND",
  },
});

searchEngine.addAll(documents);

export type SearchHit = SearchResult & SearchDocument;

export function searchDocuments(query: string, limit = 8): SearchHit[] {
  const trimmed = query.trim();
  if (!trimmed) {
    return [];
  }

  return searchEngine.search(trimmed).slice(0, limit) as SearchHit[];
}
