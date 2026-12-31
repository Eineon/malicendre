import type { Root } from "mdast";
import { visit } from "unist-util-visit";
import { createMarkdownProcessor, type MarkdownFormat } from "../markdown";
import { findReferenceLinks } from "./syntax";

export interface ExtractedReference {
  target: string;
  raw: string;
  line: number;
}

const mdProcessor = createMarkdownProcessor("md");
const mdxProcessor = createMarkdownProcessor("mdx");

/**
 * 从正文文本节点中抽取 `[[#名称]]` 与 `[[名称]]`，跳过代码、链接与标题中的文本。
 * 构建期用它做失效链接校验。
 */
export function extractReferenceTargets(
  markdown: string,
  format: MarkdownFormat = "md",
  lineOffset = 0,
): ExtractedReference[] {
  const processor = format === "mdx" ? mdxProcessor : mdProcessor;
  const tree = processor.parse(markdown) as Root;
  const references: ExtractedReference[] = [];

  visit(tree, "text", (node, _index, parent) => {
    if (
      !parent ||
      parent.type === "link" ||
      parent.type === "heading"
    ) {
      return;
    }

    for (const link of findReferenceLinks(node.value)) {
      const prefix = node.value.slice(0, link.index);
      const inlineOffset = prefix.split("\n").length - 1;
      references.push({
        target: link.target,
        raw: link.raw,
        line: (node.position?.start.line ?? 1) + inlineOffset + lineOffset,
      });
    }
  });

  return references;
}
