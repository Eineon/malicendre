export interface HeadingItem {
  depth: 2 | 3 | 4;
  id: string;
  text: string;
}

/** :::card 标题在构建期生成的锚点 */
export interface CardAnchor {
  id: string;
  title: string;
}

export interface PageMeta {
  /** 相对 source/ 的无扩展名路径，用于稳定标识页面 */
  id: string;
  /** 浏览器路由路径，例如 /basics/character-creation */
  path: string;
  /** 相对项目根目录的 Markdown 文件路径 */
  file: string;
  title: string;
  description: string;
  order: number;
  draft: boolean;
  groupId: string;
  groupTitle: string;
  headings: HeadingItem[];
  cards: CardAnchor[];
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
