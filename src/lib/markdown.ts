import type { Heading, Root, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import GithubSlugger from "github-slugger";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { splitReferenceTitle } from "./reference-title";
import type { HeadingItem } from "./routing/types";

/**
 * 共享的 Markdown / MDX 解析器。
 *
 * 标题抽取、搜索纯文本抽取与链接校验都需要与渲染阶段一致的解析配置，
 * 统一在这里构建，避免多处分别维护插件顺序。
 */
export function createMarkdownProcessor(format: "md" | "mdx") {
  const base = unified()
    .use(remarkParse)
    .use(remarkFrontmatter, ["yaml"])
    .use(remarkGfm);

  return format === "mdx" ? base.use(remarkMdx) : base;
}

interface TrimmableNode {
  value?: unknown;
  children?: unknown[];
}

/** 从标题 AST 尾部移除指定数量的纯文本字符，用于隐藏括号后缀。 */
function trimTrailingCharacters(node: TrimmableNode, count: number): number {
  if (!Array.isArray(node.children)) {
    return 0;
  }

  let remaining = count;
  while (remaining > 0 && node.children.length > 0) {
    const child = node.children[node.children.length - 1] as TrimmableNode;
    if (typeof child.value === "string") {
      const cut = Math.min(remaining, child.value.length);
      child.value = child.value.slice(0, child.value.length - cut);
      remaining -= cut;
      if ((child.value as string).length === 0) {
        node.children.pop();
      }
    } else if (Array.isArray(child.children)) {
      const removed = trimTrailingCharacters(child, remaining);
      if (removed === 0) {
        break;
      }
      remaining -= removed;
      if (child.children.length === 0) {
        node.children.pop();
      }
    } else {
      break;
    }
  }

  return count - remaining;
}

/**
 * 给 Markdown / MDX 标题写入 id，并隐藏末尾连续的半角括号后缀。
 *
 * TOC 抽取和 MDX 渲染共用这个插件与 github-slugger，保证目录链接
 * 与页面中实际的 heading id 一致。id 始终用完整原标题生成；显示文本与
 * 目录文本则去掉末尾括号后缀，完整原名保存在 node.data.anchorText。
 */
export function remarkHeadingIds() {
  return (tree: Root) => {
    const slugger = new GithubSlugger();

    visit(tree, "heading", (node: Heading) => {
      const originalText = toString(node).trim();
      const { title: displayTitle, anchorText } =
        splitReferenceTitle(originalText);
      const id = slugger.slug(anchorText);

      if (displayTitle !== originalText) {
        const hiddenLength = originalText.length - displayTitle.length;
        const removed = trimTrailingCharacters(
          node as unknown as TrimmableNode,
          hiddenLength,
        );
        if (
          removed !== hiddenLength ||
          toString(node).trim() !== displayTitle
        ) {
          // 极少见的行内结构导致无法逐节点裁剪时，保证显示结果仍正确。
          node.children = [{ type: "text", value: displayTitle }];
        }
      }

      const data = (node.data ?? {}) as {
        anchorText?: string;
        hProperties?: Record<string, unknown>;
      };

      node.data = {
        ...data,
        anchorText,
        hProperties: {
          ...(data.hProperties ?? {}),
          id,
        },
      } as unknown as Heading["data"];
    });
  };
}

export type MarkdownFormat = "md" | "mdx";

/** content 是去掉 frontmatter 后的正文时，返回正文首行在源文件中的偏移行数。 */
export function frontmatterLineOffset(raw: string, content: string): number {
  const prefixLength = raw.length - content.length;
  if (prefixLength <= 0) {
    return 0;
  }

  let lines = 0;
  for (const character of raw.slice(0, prefixLength)) {
    if (character === "\n") {
      lines += 1;
    }
  }
  return lines;
}

function createHeadingProcessor(format: MarkdownFormat) {
  return createMarkdownProcessor(format).use(remarkHeadingIds);
}

const mdHeadingProcessor = createHeadingProcessor("md");
const mdxHeadingProcessor = createHeadingProcessor("mdx");

/**
 * 从正文中抽取 h2 / h3 / h4，生成构建时 TOC 数据。
 *
 * .md 必须使用普通 Markdown 解析器。否则正文里的 LaTeX `{...}`
 * 会被 remark-mdx 当作 JavaScript 表达式并导致 Acorn 解析失败。
 */
export function extractHeadings(
  markdown: string,
  format: MarkdownFormat = "md",
  lineOffset = 0,
): HeadingItem[] {
  const processor =
    format === "mdx" ? mdxHeadingProcessor : mdHeadingProcessor;
  const tree = processor.runSync(processor.parse(markdown)) as Root;
  const headings: HeadingItem[] = [];

  visit(tree, "heading", (node: Heading) => {
    if (node.depth !== 2 && node.depth !== 3 && node.depth !== 4) {
      return;
    }

    const data = node.data as
      | { anchorText?: string; hProperties?: { id?: string } }
      | undefined;
    const id = data?.hProperties?.id;

    if (!id) {
      return;
    }

    const text = toString(node);
    headings.push({
      depth: node.depth,
      id,
      text,
      anchorText: data?.anchorText ?? text,
      order: (node.position?.start.line ?? headings.length + 1) + lineOffset,
    });
  });

  return headings;
}

interface InlineMathNode {
  type: "inlineMath";
  value: string;
  position?: {
    start: { offset?: number };
    end: { offset?: number };
  };
}

/**
 * remark-math 会把单行的 `$$...$$` 解析成行内公式。
 *
 * 对“整段只有一条公式”的情况，提升为块级 math 节点：
 * KaTeX 会按 display math 居中渲染，且不需要把源码里的 `$$` 拆成多行。
 */
export function remarkPromoteDisplayMath() {
  return (tree: Root, file: { value?: unknown }) => {
    const source = typeof file.value === "string" ? file.value : "";

    visit(tree, "paragraph", (node, index, parent) => {
      if (!parent || typeof index !== "number") {
        return;
      }

      const meaningful = node.children.filter(
        (child) => !(child.type === "text" && child.value.trim() === ""),
      );

      if (meaningful.length !== 1) {
        return;
      }

      const child = meaningful[0] as InlineMathNode;
      if (child.type !== "inlineMath" || !child.position) {
        return;
      }

      const start = child.position.start.offset;
      const end = child.position.end.offset;
      if (typeof start !== "number" || typeof end !== "number") {
        return;
      }

      const raw = source.slice(start, end);
      if (!raw.startsWith("$$") || !raw.endsWith("$$")) {
        return;
      }

      const displayMath = {
        type: "math",
        meta: null,
        value: child.value,
        position: child.position,
        // 这是 mdast-util-math 解析块级公式时写入的结构；
        // 手动构造 math 节点时必须补齐，否则 MDX 会把它当普通文本。
        data: {
          hName: "pre",
          hChildren: [
            {
              type: "element",
              tagName: "code",
              properties: {
                className: ["language-math", "math-display"],
              },
              children: [{ type: "text", value: child.value }],
            },
          ],
        },
      } as unknown as RootContent;

      parent.children.splice(index, 1, displayMath);
    });
  };
}
