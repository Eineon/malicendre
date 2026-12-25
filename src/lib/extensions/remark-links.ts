import type { Root } from "mdast";
import {
  findHuijiWikiLinks,
  findReferenceLinks,
  type HuijiWikiEdition,
  type ReferenceLinkOccurrence,
} from "../references/syntax";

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

function createReferenceLinkElement(
  link: ReferenceLinkOccurrence,
): MdxTextElement {
  const attributes: MdxAttribute[] = [
    { type: "mdxJsxAttribute", name: "target", value: link.target },
    { type: "mdxJsxAttribute", name: "raw", value: link.raw },
  ];

  if (link.label) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "label",
      value: link.label,
    });
  }

  return {
    type: "mdxJsxTextElement",
    name: "ReferenceLink",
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

function collectInlineLinks(text: string): InlineLink[] {
  const links = [
    ...findReferenceLinks(text).map((link) => ({
      index: link.index,
      raw: link.raw,
      element: createReferenceLinkElement(link),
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

/** 把 text 节点中的 `[[...]]` 转为行内链接组件；跳过代码、标题与已有链接。 */
export function remarkInlineLinks() {
  return (tree: Root) => {
    transformChildren(tree);
  };
}
