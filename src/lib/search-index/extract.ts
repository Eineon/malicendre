import { toString } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { SKIP, visit } from "unist-util-visit";
import type { MarkdownFormat } from "../markdown/headings";
import {
  stripHuijiWikiLinks,
  stripWikiCardLinks,
  stripWikiHeadingLinks,
} from "../wiki-links/syntax";

function createTextProcessor(format: MarkdownFormat) {
  const base = unified()
    .use(remarkParse)
    .use(remarkFrontmatter, ["yaml"])
    .use(remarkGfm);

  return format === "mdx" ? base.use(remarkMdx) : base;
}

const mdTextProcessor = createTextProcessor("md");
const mdxTextProcessor = createTextProcessor("mdx");

/**
 * 从正文中抽取可搜索的纯文本。
 *
 * 只保留标题、段落、表格单元与代码文本，跳过 frontmatter、定义、
 * HTML 等节点；卡片标记本身会被清理，不进入索引。
 *
 * .md 不能走 remark-mdx，否则 LaTeX 公式里的花括号会被当成 JS 表达式。
 */
export function extractPlainText(
  markdown: string,
  format: MarkdownFormat = "md",
): string {
  const processor = format === "mdx" ? mdxTextProcessor : mdTextProcessor;
  const tree = processor.parse(markdown);
  const blocks: string[] = [];

  visit(tree, (node) => {
    if (
      node.type === "paragraph" ||
      node.type === "heading" ||
      node.type === "tableCell"
    ) {
      const value = toString(node).trim();
      if (value) {
        blocks.push(value);
      }
      return SKIP;
    }

    if (node.type === "code") {
      if (node.value.trim()) {
        blocks.push(node.value.trim());
      }
      return SKIP;
    }

    if (
      node.type === "yaml" ||
      node.type === "definition" ||
      node.type === "html"
    ) {
      return SKIP;
    }
  });

  const rawText = blocks
    .join("\n")
    .replace(/^:::\s*(?:card|grid|details)\b.*$/gim, "")
    .replace(/^:::\s*$/gm, "");

  return stripHuijiWikiLinks(
    stripWikiCardLinks(stripWikiHeadingLinks(rawText)),
  )
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
