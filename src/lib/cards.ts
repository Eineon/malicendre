import GithubSlugger from "github-slugger";

/** 卡片锚点统一使用 `card-` 前缀，避免与标题 id 冲突。 */
export function cardAnchorId(
  title: string,
  slugger: GithubSlugger,
): string {
  return slugger.slug(`card-${title.trim()}`);
}
