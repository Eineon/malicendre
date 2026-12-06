import GithubSlugger from "github-slugger";
import type { Heading, Root } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import type { HeadingItem } from "../routing/types";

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
  const base = unified()
    .use(remarkParse)
    .use(remarkFrontmatter, ["yaml"])
    .use(remarkGfm);

  return (format === "mdx" ? base.use(remarkMdx) : base).use(
    remarkHeadingIds,
  );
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
