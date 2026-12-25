import GithubSlugger from "github-slugger";

export const CLASS_PAGE_DIRECTORY = "职业";

function normalizePath(value: string): string {
  return value.replace(/\\/g, "/").normalize("NFC");
}

export function isClassPageDirectory(relativeDir: string): boolean {
  return (
    normalizePath(relativeDir).replace(/\/+$/, "") === CLASS_PAGE_DIRECTORY
  );
}

export function isClassPageFile(filePath: string | undefined): boolean {
  if (!filePath) {
    return false;
  }

  const normalized = normalizePath(filePath.split("?")[0] ?? "");
  return new RegExp(
    `(?:^|/)source/${CLASS_PAGE_DIRECTORY}/[^/]+\\.(?:md|mdx)$`,
    "i",
  ).test(normalized);
}

/** 职业页主标题的稳定锚点，避免与正文标题、卡片锚点冲突。 */
export function pageTitleAnchorId(title: string): string {
  const slugger = new GithubSlugger();
  return slugger.slug(`page-title-${title.trim()}`);
}
