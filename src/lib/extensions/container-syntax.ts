import { parseCardHeader } from "../cards/header";

const CONTAINER_OPEN = /^:::\s*(card|grid|details)(?:\s+(.*?))?\s*$/i;
const CONTAINER_CLOSE = /^:::\s*$/;
const FENCE_OPEN = /^\s*(`{3,}|~{3,})/;

// remark-directive 用冒号数量区分嵌套层级。源文件统一写 :::，
// 这里按嵌套深度改写成 12、11、10… 个冒号，解析后再还原成组件。
const BASE_COLONS = 12;
const MAX_NESTING = 9;

type ContainerKind = "card" | "grid" | "details";

interface OpenContainer {
  kind: ContainerKind;
  line: number;
}

function escapeDirectiveAttribute(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function parseGridColumns(
  value: string,
  fileName: string,
  lineNumber: number,
): string | null {
  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  if (!/^\d+$/.test(trimmed)) {
    throw new Error(
      `${fileName}: :::grid 的列数必须是正整数（第 ${lineNumber} 行）。`,
    );
  }

  const columns = Number(trimmed);
  if (columns < 1 || columns > 6) {
    throw new Error(
      `${fileName}: :::grid 的列数必须在 1–6 之间（第 ${lineNumber} 行）。`,
    );
  }

  return String(columns);
}

function buildDirective(
  kind: ContainerKind,
  rawArguments: string,
  fileName: string,
  lineNumber: number,
): string {
  const args = rawArguments.trim();

  if (kind === "grid") {
    const columns = parseGridColumns(args, fileName, lineNumber);
    return columns ? `grid{columns="${columns}"}` : "grid";
  }

  if (kind === "card") {
    const { title, tags } = parseCardHeader(args);
    const attributes: string[] = [];

    if (title) {
      attributes.push(`title="${escapeDirectiveAttribute(title)}"`);
    }

    if (tags.length > 0) {
      attributes.push(
        `tags="${escapeDirectiveAttribute(tags.join(","))}"`,
      );
    }

    return attributes.length > 0
      ? `card{${attributes.join(" ")}}`
      : "card";
  }

  if (!args) {
    return kind;
  }

  return `${kind}{title="${escapeDirectiveAttribute(args)}"}`;
}

/**
 * 将 :::card / :::grid / :::details 统一转换为 remark-directive 语法，
 * 并按嵌套深度设置冒号数量，使 grid 内部的 card 能正确嵌套解析。
 *
 * 这一步只改写源文本，不生成 JSX；后续 remarkRuleContainers 会在
 * AST 层把这些容器替换成对应的 React 组件。
 */
export function transformRuleContainers(
  markdown: string,
  fileName = "unknown.md",
): string {
  const lines = markdown.split(/\r?\n/);
  const output: string[] = [];
  const stack: OpenContainer[] = [];
  let fence: string | null = null;

  for (const [index, line] of lines.entries()) {
    const lineNumber = index + 1;

    if (fence) {
      output.push(line);
      const closingFence = new RegExp(
        `^\\s*${fence[0] === "`" ? "`" : "~"}{${fence.length},}\\s*$`,
      );
      if (closingFence.test(line)) {
        fence = null;
      }
      continue;
    }

    const fenceMatch = line.match(FENCE_OPEN);
    if (fenceMatch) {
      fence = fenceMatch[1];
      output.push(line);
      continue;
    }

    const openMatch = line.match(CONTAINER_OPEN);
    if (openMatch) {
      if (stack.length >= MAX_NESTING) {
        throw new Error(
          `${fileName}: 容器嵌套超过 ${MAX_NESTING} 层（第 ${lineNumber} 行）。`,
        );
      }

      const kind = openMatch[1].toLowerCase() as ContainerKind;
      const args = openMatch[2] ?? "";
      const colonCount = BASE_COLONS - stack.length;
      const directive = buildDirective(
        kind,
        args,
        fileName,
        lineNumber,
      );

      output.push(`${":".repeat(colonCount)}${directive}`);
      stack.push({ kind, line: lineNumber });
      continue;
    }

    if (CONTAINER_CLOSE.test(line)) {
      if (stack.length > 0) {
        stack.pop();
        output.push(":".repeat(BASE_COLONS - stack.length));
      } else {
        output.push(line);
      }
      continue;
    }

    if (/^:::\s*\S/.test(line)) {
      throw new Error(
        `${fileName}: 不支持的容器语法“${line.trim()}”；可用容器为 card、grid、details（第 ${lineNumber} 行）。`,
      );
    }

    output.push(line);
  }

  if (stack.length > 0) {
    const unclosed = stack
      .map((container) => `${container.kind}（第 ${container.line} 行）`)
      .join("、");
    throw new Error(`${fileName}: 以下容器没有找到结束标记 :::：${unclosed}。`);
  }

  return output.join("\n");
}
