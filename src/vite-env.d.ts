/// <reference types="vite/client" />

declare module "virtual:malicendre-content" {
  import type { ComponentType, LazyExoticComponent } from "react";
  import type { MDXComponents } from "mdx/types";
  import type { NavNode, PageMeta } from "./lib/routing/types";

  export const pages: PageMeta[];
  export const nav: NavNode[];
  export const pageComponents: Record<
    string,
    LazyExoticComponent<ComponentType<{ components?: MDXComponents }>>
  >;
}

declare module "virtual:malicendre-search-index" {
  import type { SearchDocument } from "./lib/search-index/documents";

  export const documents: SearchDocument[];
}
