import type { Root } from "mdast";
import { findHuijiWikiLinks } from "../wiki-links/syntax";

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

function createHuijiLinkElement(
  keyword: string,
  label?: string,
): MdxTextElement {
  const attributes: MdxAttribute[] = [
    { type: "mdxJsxAttribute", name: "target", value: keyword },
  ];

  if (label) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "label",
      value: label,
    });
  }

  return {
    type: "mdxJsxTextElement",
    name: "HuijiWikiLink",
    attributes,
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
      const links = findHuijiWikiLinks(node.value);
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
        replacement.push(
          createHuijiLinkElement(link.keyword, link.label),
        );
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
 * 把文本中的 [[pf:关键词]] / [[pf:关键词|显示文本]] 转成行内
 * <HuijiWikiLink> 组件。
 *
 * 只处理 text 节点，因此行内代码和代码块不会被误匹配；
 * 也不会处理标题或已有链接内部的文本。
 */
export function remarkHuijiLinks() {
  return (tree: Root) => {
    transformChildren(tree);
  };
}
