import {
  parseFeatureArguments,
  parsePowerArguments,
  parsePowerGroupArguments,
  parseStrictAttributeSource,
} from "./features";
import {
  assertValidExplicitAnchorId,
  normalizeExplicitAnchor,
  type AnchorableContainerKind,
} from "./reference-anchors";
import { parseReferenceHeader, splitReferenceTitle } from "./reference-title";

export interface AnchorableContainerReference {
  title: string;
  anchorText: string;
  explicitAnchor?: string;
}

interface DataTableArguments {
  title?: string;
  anchorText?: string;
  explicitAnchor?: string;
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
export function parseDataTableArguments(
  rawArguments: string,
  fileName = "unknown.md",
  lineNumber = 0,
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
  let explicitAnchor: string | undefined;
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
      } else if (key === "anchor") {
        explicitAnchor = normalizeExplicitAnchor(value);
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
  let anchorText: string | undefined;

  if (title) {
    const parsed = splitReferenceTitle(title);
    title = parsed.title;
    anchorText = parsed.anchorText;
  }

  return {
    title,
    anchorText,
    explicitAnchor,
    filters: Array.from(new Set(filters)),
  };
}

function splitFilterNames(value: string, splitWhitespace: boolean): string[] {
  const pattern = splitWhitespace ? /[,，、;；\s]+/ : /[,，、;；]+/;

  return value
    .split(pattern)
    .map((item) => item.trim())
    .filter(Boolean);
}

/** 找到末尾属性块的起始花括号；引号内的花括号不算属性块。 */
function findTrailingAttributeOpening(raw: string): number {
  let quote: string | null = null;
  let escaped = false;
  let opening = -1;

  for (let index = 0; index < raw.length; index += 1) {
    const character = raw[index] ?? "";

    if (quote) {
      if (escaped) {
        escaped = false;
      } else if (character === "\\") {
        escaped = true;
      } else if (character === quote) {
        quote = null;
      }
      continue;
    }

    if (character === '"' || character === "'") {
      quote = character;
    } else if (character === "{") {
      opening = index;
    }
  }

  return opening;
}

/**
 * 读取标题末尾属性块中的 `anchor="..."`。
 * 只有整块都是合法属性且带 anchor 时才剥离；其余属性会被拒绝而不是静默丢弃。
 */
function splitTrailingAnchorBlock(
  rawArguments: string,
  kind: AnchorableContainerKind,
  fileName: string,
  lineNumber: number,
): { core: string; explicitAnchor?: string } {
  const raw = rawArguments.trim();
  if (!raw.endsWith("}")) {
    return { core: raw };
  }

  const opening = findTrailingAttributeOpening(raw);
  if (opening < 0) {
    return { core: raw };
  }

  const attributes = parseStrictAttributeSource(raw.slice(opening + 1, -1));
  const explicitAnchor = normalizeExplicitAnchor(attributes?.anchor);
  if (!attributes || !explicitAnchor) {
    return { core: raw };
  }

  const unsupported = Object.keys(attributes).filter(
    (key) => key !== "anchor",
  );
  if (unsupported.length > 0) {
    throw new Error(
      `${fileName}: :::${kind} 的花括号属性只支持 anchor，无法识别 ${unsupported.join("、")}（第 ${lineNumber} 行）。`,
    );
  }

  return {
    core: raw.slice(0, opening).trimEnd(),
    explicitAnchor,
  };
}

export function parseCardReferenceArguments(
  rawArguments: string,
  fileName: string,
  lineNumber: number,
): AnchorableContainerReference & { tags: string[] } {
  const { core, explicitAnchor } = splitTrailingAnchorBlock(
    rawArguments,
    "card",
    fileName,
    lineNumber,
  );
  return { ...parseReferenceHeader(core), explicitAnchor };
}

function parseTitleReferenceArguments(
  rawArguments: string,
  kind: "tab" | "details",
  fileName: string,
  lineNumber: number,
): AnchorableContainerReference {
  const { core, explicitAnchor } = splitTrailingAnchorBlock(
    rawArguments,
    kind,
    fileName,
    lineNumber,
  );
  return { ...splitReferenceTitle(core), explicitAnchor };
}

export function parseTabReferenceArguments(
  rawArguments: string,
  fileName = "unknown.md",
  lineNumber = 0,
): AnchorableContainerReference {
  return parseTitleReferenceArguments(
    rawArguments,
    "tab",
    fileName,
    lineNumber,
  );
}

export function parseDetailsReferenceArguments(
  rawArguments: string,
  fileName = "unknown.md",
  lineNumber = 0,
): AnchorableContainerReference {
  return parseTitleReferenceArguments(
    rawArguments,
    "details",
    fileName,
    lineNumber,
  );
}

export function parseCalloutReferenceArguments(
  rawArguments: string,
  fileName = "unknown.md",
  lineNumber = 0,
): AnchorableContainerReference & { variant: "info" | "warn" } {
  const { core, explicitAnchor } = splitTrailingAnchorBlock(
    rawArguments,
    "callout",
    fileName,
    lineNumber,
  );
  const match = core.match(/^(\S+)(?:\s+([\s\S]*))?$/);
  const variant = (match?.[1] ?? "").toLowerCase();

  if (variant !== "info" && variant !== "warn") {
    throw new Error(
      `${fileName}: :::callout 的第一个参数必须是 info 或 warn（第 ${lineNumber} 行）。`,
    );
  }

  const rawTitle = (match?.[2] ?? "").trim();
  const parsed = rawTitle
    ? splitReferenceTitle(rawTitle)
    : { title: "", anchorText: "" };

  return { variant, ...parsed, explicitAnchor };
}

function assertExplicitAnchor(
  explicitAnchor: string | undefined,
  fileName: string,
  lineNumber: number,
): void {
  if (explicitAnchor) {
    assertValidExplicitAnchorId(explicitAnchor, fileName, lineNumber);
  }
}

export function parseAnchorableContainerReference(
  kind: AnchorableContainerKind,
  rawArguments: string,
  fileName = "unknown.md",
  lineNumber = 0,
): AnchorableContainerReference | null {
  if (kind === "card") {
    const parsed = parseCardReferenceArguments(
      rawArguments,
      fileName,
      lineNumber,
    );
    const title = parsed.title || (parsed.explicitAnchor ? "卡片" : "");
    if (!title) {
      return null;
    }

    assertExplicitAnchor(parsed.explicitAnchor, fileName, lineNumber);
    return {
      title,
      anchorText: parsed.anchorText || title,
      explicitAnchor: parsed.explicitAnchor,
    };
  }

  if (kind === "feature" || kind === "power-group" || kind === "power") {
    const parsed =
      kind === "feature"
        ? parseFeatureArguments(rawArguments)
        : kind === "power-group"
          ? parsePowerGroupArguments(rawArguments)
          : parsePowerArguments(rawArguments);

    assertExplicitAnchor(parsed.explicitAnchor, fileName, lineNumber);
    return {
      title: parsed.title,
      anchorText: parsed.anchorText,
      explicitAnchor: parsed.explicitAnchor,
    };
  }

  if (kind === "tab") {
    const parsed = parseTabReferenceArguments(
      rawArguments,
      fileName,
      lineNumber,
    );
    if (!parsed.title) {
      return null;
    }

    assertExplicitAnchor(parsed.explicitAnchor, fileName, lineNumber);
    return parsed;
  }

  if (kind === "details") {
    const parsed = parseDetailsReferenceArguments(
      rawArguments,
      fileName,
      lineNumber,
    );
    const title = parsed.title || "详情";

    assertExplicitAnchor(parsed.explicitAnchor, fileName, lineNumber);
    return {
      title,
      anchorText: parsed.anchorText || title,
      explicitAnchor: parsed.explicitAnchor,
    };
  }

  if (kind === "callout") {
    const parsed = parseCalloutReferenceArguments(
      rawArguments,
      fileName,
      lineNumber,
    );
    const title = parsed.title || (parsed.variant === "warn" ? "注意" : "提示");

    assertExplicitAnchor(parsed.explicitAnchor, fileName, lineNumber);
    return {
      title,
      anchorText: parsed.anchorText || title,
      explicitAnchor: parsed.explicitAnchor,
    };
  }

  const parsed = parseDataTableArguments(rawArguments, fileName, lineNumber);
  const title = parsed.title || "数据表";

  assertExplicitAnchor(parsed.explicitAnchor, fileName, lineNumber);
  return {
    title,
    anchorText: parsed.anchorText || title,
    explicitAnchor: parsed.explicitAnchor,
  };
}
