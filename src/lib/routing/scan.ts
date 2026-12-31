import fs from "node:fs";
import path from "node:path";
import GithubSlugger from "github-slugger";
import matter from "gray-matter";
import {
  isClassPageDirectory,
  pageTitleAnchorId,
} from "../class-page";
import {
  ANCHORED_CONTAINER_OPEN,
  autoReferenceAnchorId,
  REFERENCE_ANCHOR_SPECS,
  type AnchorableContainerKind,
} from "../reference-anchors";
import {
  extractHeadings,
  frontmatterLineOffset,
  type MarkdownFormat,
} from "../markdown";
import { parseAnchorableContainerReference } from "../anchorable-arguments";
import { extractPlainText } from "../search-index/extract";
import {
  extractReferenceTargets,
  type ExtractedReference,
} from "../references/extract";
import type {
  HeadingItem,
  PageLayout,
  PageMeta,
  ReferenceAnchor,
  SourceGroup,
} from "./types";

export interface ScannedPage extends PageMeta {
  /** 仅在构建期使用，不会进入浏览器端页面元数据模块 */
  text: string;
  /** 构建期引用校验数据，不会进入浏览器端 */
  references: ExtractedReference[];
}

export interface ScanResult {
  pages: ScannedPage[];
  groups: SourceGroup[];
}

const MARKDOWN_EXTENSION = /\.(md|mdx)$/i;
const NUMERIC_PREFIX = /^(\d+)[\s._-]+/;
const FENCE_OPEN = /^\s*(`{3,}|~{3,})/;

/** 单遍收集可锚定容器，共享注册表与 slugger 以对齐渲染阶段。 */
function collectContainerAnchors(
  markdown: string,
  fileName: string,
  lineOffset: number,
): ReferenceAnchor[] {
  const lines = markdown.split(/\r?\n/);
  const anchors: ReferenceAnchor[] = [];
  const slugger = new GithubSlugger();
  let fence: string | null = null;

  for (const [index, line] of lines.entries()) {
    if (fence) {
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
      continue;
    }

    const match = line.match(ANCHORED_CONTAINER_OPEN);
    if (!match) {
      continue;
    }

    const kind = match[1]?.toLowerCase() as AnchorableContainerKind;
    const rawArguments = (match[2] ?? "").trim();
    const lineNumber = index + 1 + lineOffset;
    const spec = REFERENCE_ANCHOR_SPECS[kind];

    if (!spec) {
      continue;
    }

    const parsed = parseAnchorableContainerReference(
      kind,
      rawArguments,
      fileName,
      lineNumber,
    );
    if (!parsed) {
      continue;
    }

    if (!parsed.explicitAnchor && !spec.autoAnchor) {
      continue;
    }

    anchors.push({
      id:
        parsed.explicitAnchor ??
        autoReferenceAnchorId(kind, parsed.anchorText, slugger),
      title: parsed.title,
      anchorText: parsed.anchorText,
      ...(parsed.explicitAnchor
        ? { explicitAnchor: parsed.explicitAnchor }
        : {}),
      order: lineNumber,
      kind,
    });
  }

  return anchors;
}

const ANCHOR_KIND_LABELS: Record<ReferenceAnchor["kind"], string> = {
  "page-title": "页面标题",
  card: "卡片",
  feature: "特性",
  "power-group": "能力组",
  power: "能力",
  tab: "标签页",
  details: "详情",
  callout: "提示框",
  "data-table": "数据表",
};

/** 显式锚点绕过 slugger，必须在这里拦住它与同页标题/自动锚点的重名。 */
function assertUniquePageAnchorIds(
  headings: readonly HeadingItem[],
  anchors: readonly ReferenceAnchor[],
  fileName: string,
): void {
  const seen = new Map<
    string,
    { label: string; explicit: boolean; line: number }
  >();
  const entries = [
    ...headings.map((heading) => ({
      id: heading.id,
      label: `标题“${heading.text}”`,
      explicit: false,
      line: heading.order,
    })),
    ...anchors.map((anchor) => ({
      id: anchor.id,
      label: `${ANCHOR_KIND_LABELS[anchor.kind]}“${anchor.title}”`,
      explicit: Boolean(anchor.explicitAnchor),
      line: anchor.order,
    })),
  ];

  for (const entry of entries) {
    const existing = seen.get(entry.id);
    if (!existing) {
      seen.set(entry.id, {
        label: entry.label,
        explicit: entry.explicit,
        line: entry.line,
      });
      continue;
    }

    if (entry.explicit || existing.explicit) {
      const explicit = entry.explicit ? entry : existing;
      const other = entry.explicit ? existing : entry;
      throw new Error(
        `${fileName}: 显式锚点“${entry.id}”与同页${other.label}冲突（第 ${explicit.line} 行）。`,
      );
    }
  }
}

function toPosix(value: string): string {
  return value.split(path.sep).join("/");
}

function stripNumericPrefix(value: string): string {
  return value.replace(NUMERIC_PREFIX, "").trim();
}

function toSlug(segment: string): string {
  const slug = stripNumericPrefix(segment)
    .normalize("NFC")
    .replace(/\s+/g, "-")
    .replace(/[^\p{L}\p{N}_-]+/gu, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();

  return slug || "section";
}

function readMetaOrder(folderName: string): number {
  const match = folderName.match(NUMERIC_PREFIX);
  return match ? Number(match[1]) : 999;
}

function prettifyName(name: string): string {
  return stripNumericPrefix(name).replace(/[-_]+/g, " ").trim() || name;
}

interface FolderMeta {
  title: string;
  order: number;
}

function readFolderMeta(directory: string, folderName: string): FolderMeta {
  const metaPath = path.join(directory, "_meta.json");
  let data: Record<string, unknown> = {};

  if (fs.existsSync(metaPath)) {
    try {
      const parsed: unknown = JSON.parse(fs.readFileSync(metaPath, "utf8"));
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        data = parsed as Record<string, unknown>;
      }
    } catch (error) {
      throw new Error(
        `无法解析 ${metaPath}：${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title.trim()
      : prettifyName(folderName);
  const order =
    typeof data.order === "number" && Number.isFinite(data.order)
      ? data.order
      : readMetaOrder(folderName);

  return { title, order };
}

function readPage(
  absoluteFile: string,
  projectRoot: string,
  relativeDir: string,
  group: SourceGroup | null,
): ScannedPage {
  const raw = fs.readFileSync(absoluteFile, "utf8");
  const parsed = matter(raw);
  const data = parsed.data as Record<string, unknown>;
  const extension = path.extname(absoluteFile);
  const format: MarkdownFormat =
    extension.toLowerCase() === ".mdx" ? "mdx" : "md";
  const baseName = path.basename(absoluteFile, extension);
  const relativeFile = toPosix(path.relative(projectRoot, absoluteFile));
  const id = toPosix(path.relative(path.join(projectRoot, "source"), absoluteFile)).replace(
    MARKDOWN_EXTENSION,
    "",
  );

  const folderRoute = group?.route === "/" ? "" : (group?.route ?? "");
  const fileSlug = toSlug(baseName);
  const route =
    fileSlug === "index"
      ? folderRoute || "/"
      : `${folderRoute}/${fileSlug}`.replace(/\/+/g, "/");

  const title =
    typeof data.title === "string" && data.title.trim()
      ? data.title.trim()
      : prettifyName(baseName);
  const description =
    typeof data.description === "string" ? data.description.trim() : "";
  const order =
    typeof data.order === "number" && Number.isFinite(data.order)
      ? data.order
      : 999;
  const draft = data.draft === true;
  const layout: PageLayout = isClassPageDirectory(relativeDir)
    ? "class"
    : "standard";
  const lineOffset = frontmatterLineOffset(raw, parsed.content);
  const headings = extractHeadings(parsed.content, format, lineOffset);
  const anchors: ReferenceAnchor[] = [
    {
      id: pageTitleAnchorId(title),
      title,
      anchorText: title,
      order: 0,
      kind: "page-title",
    },
    ...collectContainerAnchors(parsed.content, relativeFile, lineOffset),
  ];
  assertUniquePageAnchorIds(headings, anchors, relativeFile);

  return {
    id,
    path: route,
    file: relativeFile,
    title,
    description,
    order,
    draft,
    layout,
    groupId: relativeDir,
    groupTitle: group?.title ?? "",
    headings,
    anchors,
    text: extractPlainText(parsed.content, format),
    references: extractReferenceTargets(parsed.content, format, lineOffset),
  };
}

function walkDirectory(
  directory: string,
  relativeDir: string,
  parentId: string,
  projectRoot: string,
  groups: SourceGroup[],
  pages: ScannedPage[],
): void {
  const folderName = path.basename(directory);
  let group: SourceGroup | null = null;

  if (relativeDir) {
    const meta = readFolderMeta(directory, folderName);
    const route = `/${relativeDir
      .split("/")
      .map(toSlug)
      .join("/")}`;

    group = {
      id: relativeDir,
      title: meta.title,
      order: meta.order,
      parentId,
      route,
    };
    groups.push(group);
  }

  const entries = fs
    .readdirSync(directory, { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith("."))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN"));

  for (const entry of entries) {
    const absoluteEntry = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      walkDirectory(
        absoluteEntry,
        relativeDir ? `${relativeDir}/${entry.name}` : entry.name,
        relativeDir,
        projectRoot,
        groups,
        pages,
      );
      continue;
    }

    if (!entry.isFile()) {
      continue;
    }

    if (entry.name === "_meta.json" || !MARKDOWN_EXTENSION.test(entry.name)) {
      continue;
    }

    pages.push(readPage(absoluteEntry, projectRoot, relativeDir, group));
  }
}

export function toPageMeta(page: ScannedPage): PageMeta {
  return {
    id: page.id,
    path: page.path,
    file: page.file,
    title: page.title,
    description: page.description,
    order: page.order,
    draft: page.draft,
    layout: page.layout,
    groupId: page.groupId,
    groupTitle: page.groupTitle,
    headings: page.headings,
    anchors: page.anchors,
  };
}

/**
 * 扫描 source/ 文件树，读取 frontmatter、标题、分组和搜索纯文本。
 *
 * 路由、侧边栏、TOC 与搜索都从这一个结果派生，不维护手写导航表。
 */
export function scanSource(projectRoot: string): ScanResult {
  const sourceDir = path.join(projectRoot, "source");

  if (!fs.existsSync(sourceDir)) {
    throw new Error(
      `找不到内容目录 ${sourceDir}。请创建 source/ 并放入 .md 或 .mdx 文件。`,
    );
  }

  const groups: SourceGroup[] = [];
  const pages: ScannedPage[] = [];

  walkDirectory(sourceDir, "", "", projectRoot, groups, pages);

  const routeOwners = new Map<string, string>();
  for (const page of pages) {
    const owner = routeOwners.get(page.path);
    if (owner) {
      throw new Error(
        `路由冲突：${page.file} 与 ${owner} 都生成 ${page.path}。请调整文件名。`,
      );
    }
    routeOwners.set(page.path, page.file);
  }

  return { pages, groups };
}
