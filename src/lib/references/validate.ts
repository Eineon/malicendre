import type { BuildMode } from "../drafts";
import type { ScannedPage } from "../routing/scan";
import { resolveReferenceCandidates } from "./resolve";

/**
 * 校验所有站内 `[[#名称]]` / `[[名称]]` 交叉引用。
 *
 * 多个候选目标不视为错误（页面会弹出选择器）；仅完全无匹配时视为断链。
 * 开发模式只警告，方便边写边调；生产构建直接失败，避免坏链上线。
 */
export function validateReferences(
  pages: readonly ScannedPage[],
  mode: BuildMode,
): void {
  const problems: string[] = [];

  for (const page of pages) {
    for (const link of page.references) {
      const candidates = resolveReferenceCandidates(
        pages,
        page.path,
        link.target,
      );
      if (candidates.length > 0) {
        continue;
      }

      problems.push(
        `${page.file} 第 ${link.line} 行：${link.raw} 找不到匹配的标题、页面标题或可引用容器。`,
      );
    }
  }

  if (problems.length === 0) {
    return;
  }

  const message = `引用链接校验失败：\n${problems
    .map((problem) => `- ${problem}`)
    .join("\n")}`;

  if (mode === "production") {
    throw new Error(message);
  }

  console.warn(`[references] ${message}`);
}
