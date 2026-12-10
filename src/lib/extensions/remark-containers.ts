import GithubSlugger from "github-slugger";
import type { Root } from "mdast";
import { cardAnchorId } from "../cards/anchors";

interface DirectiveLike {
  type: string;
  name?: string;
  attributes?: Record<string, string | null | undefined>;
  children?: unknown[];
}

interface MdxAttribute {
  type: "mdxJsxAttribute";
  name: string;
  value: string;
}

interface MdxFlowElement {
  type: "mdxJsxFlowElement";
  name: string;
  attributes: MdxAttribute[];
  children: unknown[];
}

interface AstContainer {
  type?: string;
  children?: unknown[];
}

const COMPONENT_BY_CONTAINER: Record<string, string> = {
  card: "RuleCard",
  grid: "RuleGrid",
  details: "RuleDetails",
};

function createAttributes(
  directive: DirectiveLike,
  name: string,
  slugger: GithubSlugger,
): MdxAttribute[] {
  const attributes: MdxAttribute[] = [];
  const title = directive.attributes?.title?.trim();
  const tags = directive.attributes?.tags?.trim();
  const columns = directive.attributes?.columns?.trim();

  if (name === "card" && title) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "id",
      value: cardAnchorId(title, slugger),
    });
  }

  if ((name === "card" || name === "details") && title) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "title",
      value: title,
    });
  }

  if (name === "card" && tags) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "tags",
      value: tags,
    });
  }

  if (name === "grid" && columns) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "columns",
      value: columns,
    });
  }

  return attributes;
}

function transformChildren(
  parent: AstContainer,
  slugger: GithubSlugger,
): void {
  const children = parent.children;
  if (!Array.isArray(children)) {
    return;
  }

  for (let index = 0; index < children.length; index += 1) {
    const node = children[index] as AstContainer & DirectiveLike;
    if (!node || typeof node !== "object") {
      continue;
    }

    if (node.type !== "containerDirective") {
      transformChildren(node, slugger);
      continue;
    }

    const name = node.name?.toLowerCase();
    const componentName = name ? COMPONENT_BY_CONTAINER[name] : undefined;

    if (!name || !componentName) {
      transformChildren(node, slugger);
      continue;
    }

    const replacement: MdxFlowElement = {
      type: "mdxJsxFlowElement",
      name: componentName,
      attributes: createAttributes(node, name, slugger),
      children: node.children ?? [],
    };

    children[index] = replacement;
    transformChildren(replacement, slugger);
  }
}

/**
 * 把 remark-directive 解析出的 :::card / :::grid / :::details 容器
 * 替换成 MDX 组件节点。
 *
 * 使用递归而不是一次 visit，保证 grid 内部的 card、details 内部的
 * grid 等嵌套容器都会继续转换。
 */
export function remarkRuleContainers() {
  return (tree: Root) => {
    const slugger = new GithubSlugger();
    transformChildren(tree, slugger);
  };
}
