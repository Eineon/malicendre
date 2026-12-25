import GithubSlugger from "github-slugger";
import type { Root } from "mdast";
import { cardAnchorId } from "../cards";
import { isClassPageFile } from "../class-page";
import { parseReferenceHeader } from "../reference-title";
import {
  powerAnchorId,
  powerGroupAnchorId,
  parsePowerArguments,
  parsePowerGroupArguments,
  featureAnchorId,
  parseFeatureArguments,
  parseFeaturesArguments,
} from "../features";

const CONTAINER_NAMES = [
  "card",
  "grid",
  "details",
  "callout",
  "timeline",
  "data-table",
  "tabs",
  "tab",
  "compat",
  "features",
  "feature",
  "power-group",
  "power",
] as const;
type ContainerKind = (typeof CONTAINER_NAMES)[number];

const CONTAINER_OPEN = /^([ \t]*)(:{3,})\s*([a-z][a-z0-9-]*)(.*)$/i;
const CONTAINER_KINDS = new Set<string>(CONTAINER_NAMES);
const CONTAINER_CLOSE = /^([ \t]*)(:{3,})\s*$/;
const FENCE_OPEN = /^\s*(`{3,}|~{3,})/;

// remark-directive 用冒号数量区分嵌套层级。源文件使用 3 个冒号，
// `::::tabs` 例外使用 4 个；这里按嵌套深度改写成 12、11、10… 个
// 冒号，解析后再还原成组件。
const BASE_COLONS = 12;
const MAX_NESTING = 9;

interface OpenContainer {
  kind: ContainerKind;
  line: number;
  colonCount: number;
  /** 该容器在源文件中的缩进宽度，用于把子内容统一回退到当前层级。 */
  indent: number;
}

function stripContainerIndent(line: string, indent: number): string {
  if (indent <= 0) {
    return line;
  }

  let removed = 0;
  while (removed < indent && (line[removed] === " " || line[removed] === "\t")) {
    removed += 1;
  }

  return line.slice(removed);
}

function isTolerantContainer(kind: ContainerKind): boolean {
  return (
    kind === "compat" ||
    kind === "features" ||
    kind === "feature" ||
    kind === "power-group" ||
    kind === "power"
  );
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

function splitFilterNames(value: string, splitWhitespace: boolean): string[] {
  const pattern = splitWhitespace ? /[,，、;；\s]+/ : /[,，、;；]+/;

  return value
    .split(pattern)
    .map((item) => item.trim())
    .filter(Boolean);
}

interface DataTableArguments {
  title?: string;
  filters: string[];
}

/**
 * 解析 :::data-table 的参数。
 *
 * 支持：
 *   :::data-table
 *   :::data-table{title="表名" filters="职业,类型"}
 *   :::data-table{filters="职业"} 表名
 *   :::data-table 职业
 *   :::data-table 关联属性,技能大类,类型
 *
 * 花括号内的 filters 只按逗号/顿号/分号分隔，以保留列名中的空格；
 * 不带花括号的简写兼容空格、逗号两种分隔方式。
 */
function parseDataTableArguments(
  rawArguments: string,
  fileName: string,
  lineNumber: number,
): DataTableArguments {
  const args = rawArguments.trim();

  if (!args) {
    return { filters: [] };
  }

  let attributeSource = "";
  let rawFilters = "";
  let trailingTitle = "";

  if (args.startsWith("{")) {
    const closingIndex = args.lastIndexOf("}");
    if (closingIndex === -1) {
      throw new Error(
        `${fileName}: :::data-table 的花括号参数没有闭合（第 ${lineNumber} 行）。`,
      );
    }

    trailingTitle = args.slice(closingIndex + 1).trim();
    attributeSource = args.slice(1, closingIndex).trim();
  } else if (args.includes("{")) {
    const openingIndex = args.indexOf("{");
    const closingIndex = args.lastIndexOf("}");
    if (closingIndex === -1 || closingIndex < openingIndex) {
      throw new Error(
        `${fileName}: :::data-table 的花括号参数没有闭合（第 ${lineNumber} 行）。`,
      );
    }

    trailingTitle = args.slice(0, openingIndex).trim();
    attributeSource = args.slice(openingIndex + 1, closingIndex).trim();
    const afterBrace = args.slice(closingIndex + 1).trim();
    if (afterBrace) {
      trailingTitle = trailingTitle
        ? `${trailingTitle} ${afterBrace}`
        : afterBrace;
    }
  } else if (/^[a-z][\w-]*\s*=/i.test(args)) {
    attributeSource = args;
  } else {
    rawFilters = args;
  }

  let title: string | undefined;
  let filterValue = "";

  if (attributeSource) {
    const attributePattern =
      /([a-zA-Z][\w-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s}]+))/g;
    let matched = false;

    for (const match of attributeSource.matchAll(attributePattern)) {
      matched = true;
      const key = match[1].toLowerCase();
      const value = match[2] ?? match[3] ?? match[4] ?? "";

      if (key === "filters" || key === "filter") {
        filterValue = value;
      } else if (key === "title") {
        title = value.trim() || undefined;
      }
    }

    if (!matched) {
      throw new Error(
        `${fileName}: :::data-table 的参数无法解析，请使用 filters="职业,类型"（第 ${lineNumber} 行）。`,
      );
    }
  }

  if (trailingTitle) {
    if (title) {
      throw new Error(
        `${fileName}: :::data-table 的标题重复：花括号内已有 title，花括号后又写了“${trailingTitle}”（第 ${lineNumber} 行）。`,
      );
    }

    title = trailingTitle;
  }

  const filters = [
    ...splitFilterNames(filterValue, false),
    ...splitFilterNames(rawFilters, true),
  ];

  return {
    title,
    filters: Array.from(new Set(filters)),
  };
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
    const { title, anchorText, tags } = parseReferenceHeader(args);
    const attributes: string[] = [];

    if (title) {
      attributes.push(`title="${escapeDirectiveAttribute(title)}"`);
    }

    if (anchorText !== title) {
      attributes.push(
        `anchorText="${escapeDirectiveAttribute(anchorText)}"`,
      );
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

  if (kind === "callout") {
    const match = args.match(/^(\S+)(?:\s+([\s\S]*))?$/);
    const variant = (match?.[1] ?? "").toLowerCase();

    if (variant !== "info" && variant !== "warn") {
      throw new Error(
        `${fileName}: :::callout 的第一个参数必须是 info 或 warn（第 ${lineNumber} 行）。`,
      );
    }

    const title = (match?.[2] ?? "").trim();
    const attributes = [`type="${variant}"`];

    if (title) {
      attributes.push(`title="${escapeDirectiveAttribute(title)}"`);
    }

    return `callout{${attributes.join(" ")}}`;
  }

  if (kind === "timeline") {
    if (args) {
      throw new Error(
        `${fileName}: :::timeline 不接受参数（第 ${lineNumber} 行）。`,
      );
    }

    return "timeline";
  }

  if (kind === "tabs") {
    if (args) {
      throw new Error(
        `${fileName}: ::::tabs 不接受参数（第 ${lineNumber} 行）。`,
      );
    }

    return "tabs";
  }

  if (kind === "tab") {
    if (!args) {
      throw new Error(
        `${fileName}: :::tab 需要标签标题，例如 :::tab 面板1（第 ${lineNumber} 行）。`,
      );
    }

    return `tab{title="${escapeDirectiveAttribute(args)}"}`;
  }

  if (kind === "compat") {
    return "compat";
  }

  if (kind === "features") {
    const { collapsed } = parseFeaturesArguments(args);
    return collapsed ? 'features{collapsed="true"}' : "features";
  }

  if (kind === "feature" || kind === "power" || kind === "power-group") {
    const feature =
      kind === "feature"
        ? parseFeatureArguments(args)
        : kind === "power"
          ? parsePowerArguments(args)
          : parsePowerGroupArguments(args);
    const attributes = [
      `title="${escapeDirectiveAttribute(feature.title)}"`,
    ];

    if (feature.anchorText !== feature.title) {
      attributes.push(
        `anchorText="${escapeDirectiveAttribute(feature.anchorText)}"`,
      );
    }

    if (feature.tags.length > 0) {
      attributes.push(
        `tags="${escapeDirectiveAttribute(feature.tags.join(","))}"`,
      );
    }

    if (feature.lv) {
      attributes.push(`lv="${escapeDirectiveAttribute(feature.lv)}"`);
    }
    if (feature.note) {
      attributes.push(`note="${escapeDirectiveAttribute(feature.note)}"`);
    }
    if (feature.replaces) {
      attributes.push(
        `replaces="${escapeDirectiveAttribute(feature.replaces)}"`,
      );
    }
    if (feature.archetype) {
      attributes.push(
        `archetype="${escapeDirectiveAttribute(feature.archetype)}"`,
      );
    }
    if (feature.collapsed && kind !== "power-group") {
      attributes.push('collapsed="true"');
    }

    return `${kind}{${attributes.join(" ")}}`;
  }

  if (kind === "data-table") {
    const { title, filters } = parseDataTableArguments(
      args,
      fileName,
      lineNumber,
    );
    const attributes: string[] = [];

    if (title) {
      attributes.push(`title="${escapeDirectiveAttribute(title)}"`);
    }

    if (filters.length > 0) {
      attributes.push(
        `filters="${escapeDirectiveAttribute(filters.join(","))}"`,
      );
    }

    return attributes.length > 0
      ? `data-table{${attributes.join(" ")}}`
      : "data-table";
  }

  if (!args) {
    return kind;
  }

  return `${kind}{title="${escapeDirectiveAttribute(args)}"}`;
}

/**
 * 将容器语法转换为 remark-directive，按嵌套深度设置冒号数；
 * 仅改写源文本，由 remarkRuleContainers 在 AST 层生成组件节点。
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
    const parentIndent = stack[stack.length - 1]?.indent ?? 0;
    const contentLine = stripContainerIndent(line, parentIndent);

    if (fence) {
      output.push(contentLine);
      const closingFence = new RegExp(
        `^\\s*${fence[0] === "`" ? "`" : "~"}{${fence.length},}\\s*$`,
      );
      if (closingFence.test(contentLine)) {
        fence = null;
      }
      continue;
    }

    const fenceMatch = contentLine.match(FENCE_OPEN);
    if (fenceMatch) {
      fence = fenceMatch[1];
      output.push(contentLine);
      continue;
    }

    const openMatch = contentLine.match(CONTAINER_OPEN);
    if (openMatch) {
      if (stack.length >= MAX_NESTING) {
        throw new Error(
          `${fileName}: 容器嵌套超过 ${MAX_NESTING} 层（第 ${lineNumber} 行）。`,
        );
      }

      const relativeIndent = openMatch[1].length;
      const sourceIndent = parentIndent + relativeIndent;
      const sourceColonCount = openMatch[2].length;
      const rawKind = openMatch[3].toLowerCase();

      if (!CONTAINER_KINDS.has(rawKind)) {
        throw new Error(
          `${fileName}: 不支持的容器语法“${contentLine.trim()}”；可用容器为 ${CONTAINER_NAMES.join("、")}（第 ${lineNumber} 行）。`,
        );
      }

      const kind = rawKind as ContainerKind;
      const args = openMatch[4] ?? "";

      if (kind === "tabs" && sourceColonCount < 4) {
        throw new Error(
          `${fileName}: ::::tabs 需要使用至少四个冒号（第 ${lineNumber} 行）。`,
        );
      }

      if (kind === "tab") {
        const parent = stack[stack.length - 1];

        if (!parent || parent.kind !== "tabs") {
          throw new Error(
            `${fileName}: :::tab 只能直接写在 ::::tabs 内（第 ${lineNumber} 行）。`,
          );
        }

        if (sourceColonCount >= parent.colonCount) {
          throw new Error(
            `${fileName}: :::tab 的冒号数量必须少于外层 ::::tabs（第 ${lineNumber} 行）。`,
          );
        }
      }

      if (kind === "power-group") {
        const parent = stack[stack.length - 1];

        if (!parent || parent.kind !== "features") {
          throw new Error(
            `${fileName}: ::::power-group 只能直接写在 ::::features 内（第 ${lineNumber} 行）。`,
          );
        }
      }

      if (kind === "power") {
        const parent = stack[stack.length - 1];

        if (!parent || parent.kind !== "power-group") {
          throw new Error(
            `${fileName}: :::power 只能直接写在 ::::power-group 内（第 ${lineNumber} 行）。`,
          );
        }
      }

      const colonCount = BASE_COLONS - stack.length;
      const directive = buildDirective(
        kind,
        args,
        fileName,
        lineNumber,
      );

      output.push(`${":".repeat(colonCount)}${directive}`);
      stack.push({
        kind,
        line: lineNumber,
        colonCount: sourceColonCount,
        indent: sourceIndent,
      });
      continue;
    }

    const closeMatch = contentLine.match(CONTAINER_CLOSE);
    if (closeMatch) {
      const sourceColonCount = closeMatch[2].length;

      if (stack.length === 0) {
        output.push(contentLine);
        continue;
      }

      let matchingIndex = -1;
      for (let stackIndex = stack.length - 1; stackIndex >= 0; stackIndex -= 1) {
        if (stack[stackIndex].colonCount === sourceColonCount) {
          matchingIndex = stackIndex;
          break;
        }
      }

      if (matchingIndex === -1) {
        const lowestTolerantIndex = stack.findIndex((container) =>
          isTolerantContainer(container.kind),
        );

        if (lowestTolerantIndex === -1) {
          const top = stack[stack.length - 1];
          throw new Error(
            `${fileName}: 结束标记 ${":".repeat(sourceColonCount)} 与当前打开的 ${top.kind} 容器不匹配（需要 ${":".repeat(top.colonCount)}，第 ${lineNumber} 行）。`,
          );
        }

        while (stack.length > lowestTolerantIndex) {
          stack.pop();
          output.push(":".repeat(BASE_COLONS - stack.length));
        }
        continue;
      }

      const crossesTolerantBoundary = stack
        .slice(matchingIndex)
        .some((container) => isTolerantContainer(container.kind));

      if (
        matchingIndex !== stack.length - 1 &&
        !crossesTolerantBoundary
      ) {
        const top = stack[stack.length - 1];
        throw new Error(
          `${fileName}: 结束标记 ${":".repeat(sourceColonCount)} 与当前打开的 ${top.kind} 容器不匹配（需要 ${":".repeat(top.colonCount)}，第 ${lineNumber} 行）。`,
        );
      }

      while (stack.length - 1 > matchingIndex) {
        stack.pop();
        output.push(":".repeat(BASE_COLONS - stack.length));
      }

      stack.pop();
      output.push(":".repeat(BASE_COLONS - stack.length));
      continue;
    }

    if (/^:{3,}\s*\S/.test(contentLine)) {
      throw new Error(
        `${fileName}: 不支持的容器语法“${contentLine.trim()}”；可用容器为 ${CONTAINER_NAMES.join("、")}（第 ${lineNumber} 行）。`,
      );
    }

    output.push(contentLine);
  }

  const lowestTolerantIndex = stack.findIndex((container) =>
    isTolerantContainer(container.kind),
  );

  if (lowestTolerantIndex !== -1) {
    while (stack.length > lowestTolerantIndex) {
      stack.pop();
      output.push(":".repeat(BASE_COLONS - stack.length));
    }
  }

  if (stack.length > 0) {
    const unclosed = stack
      .map(
        (container) =>
          `${container.kind}（第 ${container.line} 行，需要 ${":".repeat(container.colonCount)}）`,
      )
      .join("、");
    throw new Error(`${fileName}: 以下容器没有找到结束标记：${unclosed}。`);
  }

  return output.join("\n");
}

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
  callout: "RuleCallout",
  timeline: "RuleTimeline",
  "data-table": "RuleDataTable",
  tabs: "RuleTabs",
  tab: "RuleTab",
  compat: "RuleCompat",
  features: "RuleFeatures",
  feature: "RuleFeature",
  "power-group": "RulePowerGroup",
  power: "RulePower",
};

function createAttributes(
  directive: DirectiveLike,
  name: string,
  slugger: GithubSlugger,
): MdxAttribute[] {
  const attributes: MdxAttribute[] = [];
  const title = directive.attributes?.title?.trim();
  const anchorText =
    directive.attributes?.anchorText?.trim() || title;
  const tags = directive.attributes?.tags?.trim();
  const columns = directive.attributes?.columns?.trim();
  const type = directive.attributes?.type?.trim();
  const filters = directive.attributes?.filters?.trim();
  const lv = directive.attributes?.lv?.trim();
  const note = directive.attributes?.note?.trim();
  const replaces = directive.attributes?.replaces?.trim();
  const archetype = directive.attributes?.archetype?.trim();
  const collapsed = directive.attributes?.collapsed;

  if (name === "card" && anchorText) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "id",
      value: cardAnchorId(anchorText, slugger),
    });
  }

  if (name === "feature" && anchorText) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "id",
      value: featureAnchorId(anchorText, slugger),
    });
  }

  if (name === "power" && anchorText) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "id",
      value: powerAnchorId(anchorText, slugger),
    });
  }

  if (name === "power-group" && anchorText) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "id",
      value: powerGroupAnchorId(anchorText, slugger),
    });
  }

  if (
    (name === "card" ||
      name === "details" ||
      name === "callout" ||
      name === "data-table" ||
      name === "tab" ||
      name === "feature" ||
      name === "power" ||
      name === "power-group") &&
    title
  ) {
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

  if (
    (name === "feature" ||
      name === "power" ||
      name === "power-group") &&
    tags
  ) {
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

  if (name === "callout" && type) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "variant",
      value: type,
    });
  }

  if (name === "data-table" && filters) {
    attributes.push({
      type: "mdxJsxAttribute",
      name: "filters",
      value: filters,
    });
  }

  if (name === "features") {
    if (collapsed === "true") {
      attributes.push({
        type: "mdxJsxAttribute",
        name: "collapsed",
        value: "true",
      });
    }
  }

  if (name === "feature" || name === "power" || name === "power-group") {
    for (const [attributeName, value] of [
      ["lv", lv],
      ["note", note],
      ["replaces", replaces],
      ["archetype", archetype],
    ] as const) {
      if (value) {
        attributes.push({
          type: "mdxJsxAttribute",
          name: attributeName,
          value,
        });
      }
    }

    if (collapsed === "true" && name !== "power-group") {
      attributes.push({
        type: "mdxJsxAttribute",
        name: "collapsed",
        value: "true",
      });
    }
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

function wrapClassPageLead(tree: Root, filePath: string | undefined): void {
  if (!isClassPageFile(filePath)) {
    return;
  }

  const children = tree.children as unknown[];
  const hasLead = children.some(
    (child) =>
      (child as { name?: string } | null)?.name === "RuleClassLead",
  );
  if (hasLead) {
    return;
  }

  const featuresIndex = children.findIndex((child) => {
    const node = child as { type?: string; name?: string } | null;
    return (
      node?.type === "mdxJsxFlowElement" && node.name === "RuleFeatures"
    );
  });
  const splitIndex = featuresIndex === -1 ? children.length : featuresIndex;

  // MDX import/export 必须留在顶层；其余内容进入职业页头卡。
  let contentStart = 0;
  while (
    contentStart < splitIndex &&
    (children[contentStart] as { type?: string } | null)?.type === "mdxjsEsm"
  ) {
    contentStart += 1;
  }

  const lead: MdxFlowElement = {
    type: "mdxJsxFlowElement",
    name: "RuleClassLead",
    attributes: [],
    children: children.slice(contentStart, splitIndex),
  };

  tree.children = [
    ...children.slice(0, contentStart),
    lead,
    ...children.slice(splitIndex),
  ] as Root["children"];
}

/** 递归将 remark-directive 容器替换为 MDX 组件节点；职业页首个 features 之前包进职业头卡。 */
export function remarkRuleContainers() {
  return (tree: Root, file?: { path?: string }) => {
    const slugger = new GithubSlugger();
    transformChildren(tree, slugger);
    wrapClassPageLead(tree, file?.path);
  };
}
