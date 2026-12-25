import GithubSlugger from "github-slugger";
import { parseReferenceHeader } from "./reference-title";

export interface ContainerEntryArguments {
  title: string;
  anchorText: string;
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

/**
 * 解析容器属性字符串：支持引号值、无引号值、裸 flag、任意顺序，
 * 遇到无法识别的片段时跳过而不是抛错。
 */
function parseAttributeSource(source: string): Record<string, string> {
  const attributes: Record<string, string> = {};
  let index = 0;

  while (index < source.length) {
    while (index < source.length && /[\s,;]/.test(source[index] ?? "")) {
      index += 1;
    }
    if (index >= source.length) {
      break;
    }

    const keyMatch = source.slice(index).match(/^[a-zA-Z][\w-]*/);
    if (!keyMatch) {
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
          break;
        }

        value += character;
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
    }

    attributes[key] = value.trim();
  }

  return attributes;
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

  if (lv) result.lv = lv;
  if (note) result.note = note;
  if (replaces) result.replaces = replaces;
  if (archetype) result.archetype = archetype;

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

export function featureAnchorId(
  title: string,
  slugger: GithubSlugger,
): string {
  return slugger.slug(`feature-${title.trim()}`);
}

export function powerGroupAnchorId(
  title: string,
  slugger: GithubSlugger,
): string {
  return slugger.slug(`power-group-${title.trim()}`);
}

export function powerAnchorId(
  title: string,
  slugger: GithubSlugger,
): string {
  return slugger.slug(`power-${title.trim()}`);
}
