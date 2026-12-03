import type { Root } from "mdast";
import { findWikiLinks } from "../wiki-links/syntax";

interface MdxAttribute {
  type: "mdxJsxAttribute";
  name: string;
  value: string;
}

interface MdxTextElement {
  type: "mdxJsxTextElement";
  name: string;
  attributes: MdxAttribute[];
  children: unknown[];
}

interface AstParent {
  type?: string;
  children?: unknown[];
}

function createWikiLinkElement(target: string): MdxTextElement {
  return {
    type: "mdxJsxTextElement",
    name: "WikiLink",
    attributes: [{ type: "mdxJsxAttribute", name: "target", value: target }],
    children: [],
  };
}

function transformChildren(parent: AstParent): void {
  const children = parent.children;
  if (!Array.isArray(children)) {
    return;
  }

  for (let index = 0; index < children.length; index += 1) {
    const node = children[index] as AstParent & {
      type?: string;
      value?: string;
    };

    if (!node || typeof node !== "object") {
      continue;
    }

    if (
      node.type === "text" &&
      typeof node.value === "string" &&
      parent.type !== "link" &&
      parent.type !== "image" &&
      parent.type !== "heading"
    ) {
      const links = findWikiLinks(node.value);
      if (links.length === 0) {
        continue;
      }

      const replacement: unknown[] = [];
      let cursor = 0;

      for (const link of links) {
        if (link.index > cursor) {
          replacement.push({
            type: "text",
            value: node.value.slice(cursor, link.index),
          });
        }
        replacement.push(createWikiLinkElement(link.target));
        cursor = link.index + link.raw.length;
      }

      if (cursor < node.value.length) {
        replacement.push({
          type: "text",
          value: node.value.slice(cursor),
        });
      }

      children.splice(index, 1, ...replacement);
      index += replacement.length - 1;
      continue;
    }

    transformChildren(node);
  }
}

/**
 * 把文本中的 [[#标题]] 转成行内 <WikiLink> 组件。
 *
 * 实际目标解析在浏览器端完成，以便统一处理同页优先、跨文件唯一匹配
 * 和标题上下文显示；构建期 validateWikiLinks 负责坏链拦截。
 */
export function remarkWikiLinks() {
  return (tree: Root) => {
    transformChildren(tree);
  };
}
