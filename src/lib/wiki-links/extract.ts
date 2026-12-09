import type { Root } from "mdast";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import type { MarkdownFormat } from "../markdown/headings";
import { findAllWikiLinks, type WikiLinkKind } from "./syntax";

export interface WikiLinkReference {
  kind: WikiLinkKind;
  target: string;
  line: number;
}

function createProcessor(format: MarkdownFormat) {
  const base = unified()
    .use(remarkParse)
    .use(remarkFrontmatter, ["yaml"])
    .use(remarkGfm);

  return format === "mdx" ? base.use(remarkMdx) : base;
}

const mdProcessor = createProcessor("md");
const mdxProcessor = createProcessor("mdx");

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
