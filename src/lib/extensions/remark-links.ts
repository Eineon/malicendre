import type { Root } from "mdast";
import {
  findAllWikiLinks,
  findHuijiWikiLinks,
  type HuijiWikiEdition,
  type WikiLinkOccurrence,
} from "../wiki-links/syntax";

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

interface InlineLink {
  index: number;
  raw: string;
  element: MdxTextElement;
}

function createWikiLinkElement(link: WikiLinkOccurrence): MdxTextElement {
  const attributes: MdxAttribute[] = [
    { type: "mdxJsxAttribute", name: "target", value: link.target },
  ];

  if (link.label) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "label",
      value: link.label,
    });
  }

  if (link.kind === "card") {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "kind",
      value: "card",
    });
  }

  return {
    type: "mdxJsxTextElement",
    name: "WikiLink",
    attributes,
    children: [],
  };
}

function createHuijiLinkElement(
  edition: HuijiWikiEdition,
  keyword: string,
  label?: string,
): MdxTextElement {
  const attributes: MdxAttribute[] = [
    { type: "mdxJsxAttribute", name: "edition", value: edition },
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

/** 同一段文本里的站内链接与灰机外链，按出现位置合并排序。 */
function collectInlineLinks(text: string): InlineLink[] {
  const links = [
    ...findAllWikiLinks(text).map((link) => ({
      index: link.index,
      raw: link.raw,
      element: createWikiLinkElement(link),
    })),
    ...findHuijiWikiLinks(text).map((link) => ({
      index: link.index,
      raw: link.raw,
      element: createHuijiLinkElement(
        link.edition,
        link.keyword,
        link.label,
      ),
    })),
  ];

  return links.sort((left, right) => left.index - right.index);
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
      const links = collectInlineLinks(node.value);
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
        replacement.push(link.element);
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
 * 把文本中的 [[#标题]]、[[卡片标题]] 与 [[pf1:关键词]] / [[pf2:关键词]]
 * （可带 |显示文本）转成行内 <WikiLink> / <HuijiWikiLink> 组件。
 *
 * 站内链接的实际目标解析在浏览器端完成，以便统一处理同页优先、跨文件
 * 唯一匹配和标题上下文显示；构建期 validateWikiLinks 负责坏链拦截。
 * 只处理 text 节点，因此行内代码、代码块、标题与已有链接内部不会被误匹配。
 */
export function remarkInlineLinks() {
  return (tree: Root) => {
    transformChildren(tree);
  };
}
