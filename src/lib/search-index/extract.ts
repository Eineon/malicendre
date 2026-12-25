import { toString } from "mdast-util-to-string";
import { SKIP, visit } from "unist-util-visit";
import {
  formatFeatureLevel,
  parsePowerArguments,
  parsePowerGroupArguments,
  parseFeatureArguments,
  type ContainerEntryArguments,
} from "../features";
import { createMarkdownProcessor, type MarkdownFormat } from "../markdown";
import { formatUnitText, getUnitDefinition } from "../units";
import {
  stripHuijiWikiLinks,
  stripReferenceLinks,
} from "../references/syntax";

const mdTextProcessor = createMarkdownProcessor("md");
const mdxTextProcessor = createMarkdownProcessor("mdx");

function containerEntrySearchText(entry: ContainerEntryArguments): string {
  return [
    entry.anchorText,
    ...entry.tags,
    formatFeatureLevel(entry.lv),
    entry.note,
    entry.archetype,
    entry.replaces,
  ]
    .filter(Boolean)
    .join(" ");
}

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
    .replace(
      /^[ \t]*:{3,}\s*feature\b(?:\s+(.*))?$/gim,
      (_match, rawArguments?: string) =>
        containerEntrySearchText(parseFeatureArguments(rawArguments ?? "")),
    )
    .replace(
      /^[ \t]*:{3,}\s*power-group\b(?:\s+(.*))?$/gim,
      (_match, rawArguments?: string) =>
        containerEntrySearchText(parsePowerGroupArguments(rawArguments ?? "")),
    )
    .replace(
      /^[ \t]*:{3,}\s*power\b(?:\s+(.*))?$/gim,
      (_match, rawArguments?: string) =>
        containerEntrySearchText(parsePowerArguments(rawArguments ?? "")),
    )
    .replace(
      /^[ \t]*:{3,}\s*(?:card|grid|details|callout|timeline|data-table|tabs|tab|compat|features|feature|power-group|power)\b.*$/gim,
      "",
    )
    .replace(/^[ \t]*:{3,}\s*$/gm, "")
    .replace(
      /:([a-zA-Z][a-zA-Z0-9-]*)\[([^\]\n]+)\](?:\{[^}\n]*\})?/g,
      (match, unit: string, value: string) => {
        const definition = getUnitDefinition(unit);

        return definition ? formatUnitText(value.trim(), unit) : match;
      },
    );

  return stripHuijiWikiLinks(stripReferenceLinks(rawText))
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
