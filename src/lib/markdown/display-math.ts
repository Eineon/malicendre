import type { Root, RootContent } from "mdast";
import { visit } from "unist-util-visit";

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
