export interface HeadingItem {
  depth: 2 | 3 | 4;
  id: string;
  text: string;
  anchorText: string;
  order: number;
}

export type ReferenceTargetKind =
  | "page-title"
  | "heading"
  | "card"
  | "feature"
  | "power-group"
  | "power"
  | "tab"
  | "details"
  | "callout"
  | "data-table";

export interface ReferenceAnchor {
  id: string;
  title: string;
  anchorText: string;
  /** 作者显式写入的 {anchor="..."}；同时作为额外引用名。 */
  explicitAnchor?: string;
  order: number;
  kind: Exclude<ReferenceTargetKind, "heading">;
}

export type PageLayout = "standard" | "class";

export interface PageMeta {
  id: string;
  path: string;
  file: string;
  title: string;
  description: string;
  order: number;
  draft: boolean;
  layout: PageLayout;
  groupId: string;
  groupTitle: string;
  headings: HeadingItem[];
  anchors: ReferenceAnchor[];
}

export interface NavPage {
  type: "page";
  page: PageMeta;
}

export interface NavGroup {
  type: "group";
  id: string;
  title: string;
  order: number;
  children: NavNode[];
}

export type NavNode = NavPage | NavGroup;

export interface SourceGroup {
  id: string;
  title: string;
  order: number;
  parentId: string;
  route: string;
}
