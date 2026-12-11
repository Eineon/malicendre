import type { Root } from "mdast";
import { visit } from "unist-util-visit";
import { createMarkdownProcessor, type MarkdownFormat } from "../markdown";
import { findAllWikiLinks, type WikiLinkKind } from "./syntax";

export interface WikiLinkReference {
  kind: WikiLinkKind;
  target: string;
  line: number;
}

const mdProcessor = createMarkdownProcessor("md");
const mdxProcessor = createMarkdownProcessor("mdx");

/**
 * 从正文文本节点中抽取 [[#标题]] 与 [[卡片标题]]，跳过代码、链接与标题中的文本。
 * 构建期用它做失效链接校验。
 */
export function extractWikiLinkTargets(
  markdown: string,
  format: MarkdownFormat = "md",
): WikiLinkReference[] {
  const processor = format === "mdx" ? mdxProcessor : mdProcessor;
  const tree = processor.parse(markdown) as Root;
  const references: WikiLinkReference[] = [];

  visit(tree, "text", (node, _index, parent) => {
    if (
      !parent ||
      parent.type === "link" ||
      parent.type === "heading"
    ) {
      return;
    }

    for (const link of findAllWikiLinks(node.value)) {
      const prefix = node.value.slice(0, link.index);
      const lineOffset = prefix.split("\n").length - 1;
      references.push({
        kind: link.kind,
        target: link.target,
        line: (node.position?.start.line ?? 1) + lineOffset,
      });
    }
  });

  return references;
}
