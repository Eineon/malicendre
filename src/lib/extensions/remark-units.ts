import type { Root } from "mdast";
import { toString } from "mdast-util-to-string";
import { getUnitDefinition, resolveUnitColor } from "../units";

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

interface AstNode {
  type?: string;
  name?: string;
  attributes?: Record<string, string | null | undefined>;
  children?: unknown[];
  position?: {
    start?: { offset?: number };
    end?: { offset?: number };
  };
}

function getSourceText(node: AstNode, source: string): string | undefined {
  const start = node.position?.start?.offset;
  const end = node.position?.end?.offset;

  if (
    typeof start === "number" &&
    typeof end === "number" &&
    start >= 0 &&
    end > start
  ) {
    return source.slice(start, end);
  }

  return undefined;
}

function serializeAttributes(
  attributes: AstNode["attributes"],
): string {
  if (!attributes) {
    return "";
  }

  const entries = Object.entries(attributes).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );

  if (entries.length === 0) {
    return "";
  }

  return `{${entries.map(([key, value]) => `${key}="${value}"`).join(" ")}}`;
}

function restoreDirectiveText(node: AstNode, source: string): string {
  const sourceText = getSourceText(node, source);
  if (sourceText !== undefined) {
    return sourceText;
  }

  const label = toString(
    node as unknown as Parameters<typeof toString>[0],
  ).trim();
  const bracket = label
    ? `[${label}]`
    : (node.children?.length ?? 0) > 0
      ? "[]"
      : "";

  return `:${node.name ?? ""}${bracket}${serializeAttributes(node.attributes)}`;
}

function transformChildren(
  parent: AstNode,
  source: string,
  filePath: string,
): void {
  const children = parent.children;
  if (!Array.isArray(children)) {
    return;
  }

  for (let index = 0; index < children.length; index += 1) {
    const node = children[index] as AstNode;
    if (!node || typeof node !== "object") {
      continue;
    }

    if (node.type === "textDirective") {
      const name = node.name?.toLowerCase() ?? "";
      const definition = name ? getUnitDefinition(name) : undefined;
      const sourceText = getSourceText(node, source);

      if (definition) {
        const hasBrackets =
          sourceText !== undefined
            ? sourceText.includes("[")
            : (node.children?.length ?? 0) > 0;

        if (!hasBrackets) {
          children[index] = {
            type: "text",
            value: sourceText ?? `:${node.name ?? ""}`,
          };
          continue;
        }

        const value = toString(
          node as unknown as Parameters<typeof toString>[0],
        ).trim();

        if (!value) {
          throw new Error(
            `${filePath ? `${filePath}: ` : ""}:${name} 语法缺少数值，请写成 :${name}[2] 或 :${name}[任意]。`,
          );
        }

        const color = resolveUnitColor(node.attributes?.color);
        const attributes: MdxAttribute[] = [
          { type: "mdxJsxAttribute", name: "unit", value: name },
          { type: "mdxJsxAttribute", name: "value", value },
        ];

        if (color) {
          attributes.push({
            type: "mdxJsxAttribute",
            name: "color",
            value: color,
          });
        }

        const replacement: MdxTextElement = {
          type: "mdxJsxTextElement",
          name: "UnitBadge",
          attributes,
          children: [],
        };

        children[index] = replacement;
        continue;
      }

      children[index] = {
        type: "text",
        value: restoreDirectiveText(node, source),
      };
      continue;
    }

    transformChildren(node, source, filePath);
  }
}

/** 仅把 UNIT_CONFIG 中登记的 `:<unit>[<value>]` 转为 `<UnitBadge />`；裸 `:name` 和未知单位保留原文。 */
export function remarkUnitBadges() {
  return (
    tree: Root,
    file: { path?: unknown; value?: unknown },
  ) => {
    const filePath = typeof file.path === "string" ? file.path : "";
    const source = typeof file.value === "string" ? file.value : "";
    transformChildren(tree as AstNode, source, filePath);
  };
}
