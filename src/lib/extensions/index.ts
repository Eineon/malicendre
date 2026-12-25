import matter from "gray-matter";
import type { Plugin } from "vite";
import { escapeHuijiLinkColons } from "../references/protect";
import { transformRuleContainers } from "./containers";

interface SourceExtension {
  name: string;
  transform: (markdown: string, fileName: string) => string;
}

/**
 * 源文件扩展注册表。新增容器时需同步更新
 * src/lib/extensions/mdx-components.tsx 中的组件映射。
 */
const sourceExtensions: SourceExtension[] = [
  {
    name: "containers",
    transform: transformRuleContainers,
  },
  {
    name: "huiji-wiki-links",
    transform: escapeHuijiLinkColons,
  },
];

function applySourceExtensions(
  markdown: string,
  fileName: string,
): string {
  return sourceExtensions.reduce(
    (content, extension) => extension.transform(content, fileName),
    markdown,
  );
}

function isMarkdownFile(fileName: string): boolean {
  return /\.(md|mdx)$/i.test(fileName);
}

/** 在 MDX 编译前预处理源文件扩展并剥离 frontmatter。 */
export function sourceExtensionsPlugin(): Plugin {
  return {
    name: "malicendre-source-extensions",
    enforce: "pre",
    transform(code, id) {
      const [file] = id.split("?");
      if (!file || !isMarkdownFile(file)) {
        return null;
      }

      const parsed = matter(code);

      return {
        code: applySourceExtensions(parsed.content, file),
        map: null,
      };
    },
  };
}
