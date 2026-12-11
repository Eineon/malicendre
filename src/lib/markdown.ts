import type { Heading, Root, RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import GithubSlugger from "github-slugger";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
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

/**
 * 给 Markdown / MDX 标题写入 id。
 *
 * TOC 抽取和 MDX 渲染共用这个插件与 github-slugger，保证目录链接
 * 与页面中实际的 heading id 一致。
 */
export function remarkHeadingIds() {
  return (tree: Root) => {
    const slugger = new GithubSlugger();

    visit(tree, "heading", (node: Heading) => {
      const id = slugger.slug(toString(node));
      const data = (node.data ?? {}) as {
        hProperties?: Record<string, unknown>;
      };

      node.data = {
        ...data,
        hProperties: {
          ...(data.hProperties ?? {}),
          id,
        },
      };
    });
  };
}

export type MarkdownFormat = "md" | "mdx";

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
      | { hProperties?: { id?: string } }
      | undefined;
    const id = data?.hProperties?.id;

    if (!id) {
      return;
    }

    headings.push({
      depth: node.depth,
      id,
      text: toString(node),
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
