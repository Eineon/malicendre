import type { BuildMode } from "../drafts";
import type { ScannedPage } from "../routing/scan";
import { resolveCardLink, resolveWikiLink } from "./resolve";

function describeCandidate(candidate: {
  page: { title: string };
  heading?: { text: string };
  card?: { title: string };
}): string {
  const label = candidate.heading?.text ?? candidate.card?.title ?? "";
  return `${candidate.page.title} / ${label}`;
}

/**
 * 校验所有 [[#标题]] 与 [[卡片标题]] 链接。
 *
 * 开发模式只警告，方便边写边调；生产构建直接失败，避免坏链上线。
 */
export function validateWikiLinks(
  pages: readonly ScannedPage[],
  mode: BuildMode,
): void {
  const problems: string[] = [];

  for (const page of pages) {
    for (const link of page.wikiLinks) {
      const resolution =
        link.kind === "card"
          ? resolveCardLink(pages, page.path, link.target)
          : resolveWikiLink(pages, page.path, link.target);
      if (resolution.ok) {
        continue;
      }

      const where = `${page.file} 第 ${link.line} 行`;
      const syntax =
        link.kind === "card" ? `[[${link.target}]]` : `[[#${link.target}]]`;
      const noun = link.kind === "card" ? "卡片标题" : "标题";

      if (resolution.reason === "missing") {
        problems.push(`${where}：${syntax} 找不到同名${noun}。`);
      } else {
        const candidates = resolution.candidates
          .map(describeCandidate)
          .join("；");
        problems.push(
          `${where}：${syntax} 有多个候选${noun}：${candidates}。`,
        );
      }
    }
  }

  if (problems.length === 0) {
    return;
  }

  const message = `Wiki 链接校验失败：\n${problems
    .map((problem) => `- ${problem}`)
    .join("\n")}`;

  if (mode === "production") {
    throw new Error(message);
  }

  console.warn(`[wiki-link] ${message}`);
}
