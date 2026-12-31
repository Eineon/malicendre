import { normalizeExplicitAnchor } from "./reference-anchors";
import { parseReferenceHeader } from "./reference-title";

export interface ContainerEntryArguments {
  title: string;
  anchorText: string;
  explicitAnchor?: string;
  tags: string[];
  lv?: string;
  note?: string;
  replaces?: string;
  archetype?: string;
  collapsed: boolean;
}

export interface FeaturesArguments {
  collapsed: boolean;
}

export function isTruthyFlag(
  value: string | boolean | undefined,
): boolean {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value !== "string") {
    return false;
  }

  const normalized = value.trim().toLowerCase();
  return (
    normalized === "" ||
    normalized === "true" ||
    normalized === "1" ||
    normalized === "yes" ||
    normalized === "on"
  );
}

function readAttributeSource(source: string): {
  attributes: Record<string, string>;
  valid: boolean;
} {
  const attributes: Record<string, string> = {};
  let index = 0;
  let valid = true;

  while (index < source.length) {
    while (index < source.length && /[\s,;]/.test(source[index] ?? "")) {
      index += 1;
    }
    if (index >= source.length) {
      break;
    }

    const keyMatch = source.slice(index).match(/^[a-zA-Z][\w-]*/);
    if (!keyMatch) {
      valid = false;
      index += 1;
      continue;
    }

    const originalKey = keyMatch[0];
    const key = originalKey.toLowerCase();
    index += originalKey.length;

    while (index < source.length && /\s/.test(source[index] ?? "")) {
      index += 1;
    }

    if (source[index] !== "=") {
      attributes[key] = "true";
      continue;
    }

    index += 1;
    while (index < source.length && /\s/.test(source[index] ?? "")) {
      index += 1;
    }

    let value = "";
    const quote = source[index];

    if (quote === '"' || quote === "'") {
      index += 1;
      let escaped = false;
      let closed = false;

      while (index < source.length) {
        const character = source[index] ?? "";
        index += 1;

        if (escaped) {
          value += character;
          escaped = false;
          continue;
        }

        if (character === "\\") {
          escaped = true;
          continue;
        }

        if (character === quote) {
          closed = true;
          break;
        }

        value += character;
      }

      if (!closed) {
        valid = false;
      }
    } else {
      const start = index;
      while (
        index < source.length &&
        !/[\s,;]/.test(source[index] ?? "")
      ) {
        index += 1;
      }
      value = source.slice(start, index);
      if (/[{}'"]/.test(value)) {
        valid = false;
      }
    }

    attributes[key] = value.trim();
  }

  return { attributes, valid };
}

/**
 * 解析容器属性字符串：支持引号值、无引号值、裸 flag、任意顺序，
 * 遇到无法识别的片段时跳过而不是抛错。
 */
export function parseAttributeSource(source: string): Record<string, string> {
  return readAttributeSource(source).attributes;
}

/** 仅当整段都是合法属性时返回结果；用于区分属性块与标题中的花括号文本。 */
export function parseStrictAttributeSource(
  source: string,
): Record<string, string> | null {
  const { attributes, valid } = readAttributeSource(source);
  return valid ? attributes : null;
}

function extractAttributeSource(rawArguments: string): string {
  const raw = rawArguments.trim();
  const opening = raw.indexOf("{");

  if (opening === -1) {
    return raw;
  }

  const rest = raw.slice(opening + 1);
  const closing = rest.lastIndexOf("}");
  return closing === -1 ? rest : rest.slice(0, closing);
}

function parseContainerEntryArguments(
  rawArguments: string,
  fallbackTitle: string,
): ContainerEntryArguments {
  const raw = rawArguments.trim();
  const opening = raw.indexOf("{");
  const titlePart = (opening === -1 ? raw : raw.slice(0, opening)).trim();
  const attributes = parseAttributeSource(extractAttributeSource(raw));
  const {
    title: parsedTitle,
    anchorText: parsedAnchorText,
    tags,
  } = parseReferenceHeader(titlePart);
  const title = parsedTitle || fallbackTitle;
  const anchorText = parsedAnchorText || title;
  const result: ContainerEntryArguments = {
    title,
    anchorText,
    tags,
    collapsed: isTruthyFlag(attributes.collapsed),
  };

  const lv = attributes.lv?.trim();
  const note = attributes.note?.trim();
  const replaces = attributes.replaces?.trim();
  const archetype = attributes.archetype?.trim();
  const explicitAnchor = normalizeExplicitAnchor(attributes.anchor);

  if (lv) result.lv = lv;
  if (note) result.note = note;
  if (replaces) result.replaces = replaces;
  if (archetype) result.archetype = archetype;
  if (explicitAnchor) result.explicitAnchor = explicitAnchor;

  return result;
}

export function parseFeatureArguments(
  rawArguments: string,
): ContainerEntryArguments {
  return parseContainerEntryArguments(rawArguments, "未命名特性");
}

export function parsePowerGroupArguments(
  rawArguments: string,
): ContainerEntryArguments {
  return parseContainerEntryArguments(rawArguments, "未命名能力组");
}

export function parsePowerArguments(
  rawArguments: string,
): ContainerEntryArguments {
  return parseContainerEntryArguments(rawArguments, "未命名能力");
}

export function parseFeaturesArguments(
  rawArguments: string,
): FeaturesArguments {
  const raw = rawArguments.trim();
  const attributes = raw
    ? parseAttributeSource(extractAttributeSource(raw))
    : {};

  return {
    collapsed: isTruthyFlag(attributes.collapsed),
  };
}

export function formatFeatureLevel(value: string | undefined):
  | string
  | undefined {
  const trimmed = value?.trim();
  if (!trimmed) {
    return undefined;
  }

  return /^\d+$/.test(trimmed) ? `${trimmed}级` : trimmed;
}
