import matter from "gray-matter";
import type { Plugin } from "vite";
import { escapeHuijiLinkColons } from "../wiki-links/protect";
import { transformRuleContainers } from "./container-syntax";

export interface SourceExtension {
  name: string;
  transform: (markdown: string, fileName: string) => string;
}

/**
 * 源文件扩展注册表。
 *
 * 当前支持 :::card、:::grid、:::details 三种容器。新增容器时，
 * 在这里更新转换函数，并在 src/lib/extensions/mdx-components.tsx
 * 注册对应的渲染组件。构建插件、搜索索引和 TOC 都会看到转换后的
 * 同一种内容形态。
 */
export const sourceExtensions: SourceExtension[] = [
  {
    name: "containers",
    transform: transformRuleContainers,
  },
  {
    name: "huiji-wiki-links",
    transform: escapeHuijiLinkColons,
  },
];

export function applySourceExtensions(
  markdown: string,
  fileName: string,
): string {
  return sourceExtensions.reduce(
    (content, extension) => extension.transform(content, fileName),
    markdown,
  );
}

export function isMarkdownFile(fileName: string): boolean {
  return /\.(md|mdx)$/i.test(fileName);
}

/**
 * 在 MDX 编译之前处理 :::card 等源文件扩展。
 *
 * 这里只把源文本转换为 remark-directive 语法，并去掉 frontmatter；
 * 真正的组件节点由 remark-containers.ts 在 AST 层生成。
 */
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
