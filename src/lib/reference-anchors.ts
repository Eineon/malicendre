import type GithubSlugger from "github-slugger";

export type AnchorableContainerKind =
  | "card"
  | "feature"
  | "power-group"
  | "power"
  | "tab"
  | "details"
  | "callout"
  | "data-table";

type ReferenceAnchorSpec =
  | { autoAnchor: true; idPrefix: string }
  | { autoAnchor: false };

/** 可参与站内引用与自定义锚点的容器清单。 */
export const REFERENCE_ANCHOR_SPECS: Record<
  AnchorableContainerKind,
  ReferenceAnchorSpec
> = {
  card: { autoAnchor: true, idPrefix: "card-" },
  feature: { autoAnchor: true, idPrefix: "feature-" },
  "power-group": { autoAnchor: true, idPrefix: "power-group-" },
  power: { autoAnchor: true, idPrefix: "power-" },
  tab: { autoAnchor: false },
  details: { autoAnchor: false },
  callout: { autoAnchor: false },
  "data-table": { autoAnchor: false },
};

export const ANCHORABLE_CONTAINER_KINDS = Object.keys(
  REFERENCE_ANCHOR_SPECS,
) as AnchorableContainerKind[];

const ANCHORABLE_KIND_PATTERN = [...ANCHORABLE_CONTAINER_KINDS]
  .sort((left, right) => right.length - left.length)
  .join("|");

/** 从原始 Markdown 行中识别可锚定容器；新增容器只需改 REFERENCE_ANCHOR_SPECS。 */
export const ANCHORED_CONTAINER_OPEN = new RegExp(
  `^[ \\t]*:{3,}\\s*(${ANCHORABLE_KIND_PATTERN})(?=\\s|\\{|$)(.*)$`,
  "i",
);

const VALID_EXPLICIT_ANCHOR = /^[\p{L}\p{N}_-]+$/u;

export function autoReferenceAnchorId(
  kind: AnchorableContainerKind,
  anchorText: string,
  slugger: GithubSlugger,
): string {
  const spec = REFERENCE_ANCHOR_SPECS[kind];
  const prefix = spec.autoAnchor ? spec.idPrefix : "";
  return slugger.slug(`${prefix}${anchorText.trim()}`);
}

export function normalizeExplicitAnchor(
  raw: string | null | undefined,
): string | undefined {
  const value = raw?.trim();
  return value || undefined;
}

export function assertValidExplicitAnchorId(
  id: string,
  fileName: string,
  lineNumber: number,
): void {
  if (!VALID_EXPLICIT_ANCHOR.test(id)) {
    throw new Error(
      `${fileName}: 显式锚点“${id}”只能使用中文、字母、数字、连字符和下划线（第 ${lineNumber} 行）。`,
    );
  }
}
