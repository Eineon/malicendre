import path from "node:path";
import type { Plugin, ViteDevServer } from "vite";
import type { BuildMode } from "../drafts";
import { buildContentModel, type ContentModel } from "./build-content";

const CONTENT_ID = "virtual:malicendre-content";
const RESOLVED_CONTENT_ID = `\0${CONTENT_ID}`;
const SEARCH_ID = "virtual:malicendre-search-index";
const RESOLVED_SEARCH_ID = `\0${SEARCH_ID}`;

function createContentModule(model: ContentModel): string {
  const imports = model.pages.map((page, index) => {
    const importPath = `/${page.file.replace(/\\/g, "/")}`;
    return `const Page${index} = lazy(() => import(${JSON.stringify(importPath)}));`;
  });
  const componentEntries = model.pages.map(
    (page, index) => `  ${JSON.stringify(page.id)}: Page${index},`,
  );

  return [
    'import { lazy } from "react";',
    "",
    ...imports,
    "",
    `export const pages = ${JSON.stringify(model.pages, null, 2)};`,
    "",
    `export const nav = ${JSON.stringify(model.nav, null, 2)};`,
    "",
    "export const pageComponents = {",
    ...componentEntries,
    "};",
    "",
  ].join("\n");
}

function createSearchModule(model: ContentModel): string {
  return [
    `export const documents = ${JSON.stringify(model.searchDocuments, null, 2)};`,
    "",
  ].join("\n");
}

function isContentFile(fileName: string): boolean {
  return /\.(md|mdx)$/i.test(fileName) || path.basename(fileName) === "_meta.json";
}

/**
 * 从 source/ 生成虚拟模块：
 * - virtual:malicendre-content：页面元数据、导航树、懒加载组件映射
 * - virtual:malicendre-search-index：构建期抽取的纯文本搜索文档
 *
 * 生产构建只把过滤后的页面写入 import 语句，草稿内容不会进入产物。
 */
export function malicendreContentPlugin(): Plugin {
  let root = process.cwd();
  let isProductionBuild = false;
  let model: ContentModel | null = null;
  let reloadTimer: ReturnType<typeof setTimeout> | undefined;

  const mode = (): BuildMode =>
    isProductionBuild ? "production" : "development";

  const getModel = (): ContentModel => {
    model ??= buildContentModel(root, mode());
    return model;
  };

  const invalidateVirtualModules = (server: ViteDevServer) => {
    model = null;

    for (const id of [RESOLVED_CONTENT_ID, RESOLVED_SEARCH_ID]) {
      const virtualModule = server.moduleGraph.getModuleById(id);
      if (virtualModule) {
        server.moduleGraph.invalidateModule(virtualModule);
      }
    }
  };

  return {
    name: "malicendre-content",
    configResolved(config) {
      root = config.root;
      isProductionBuild = config.command === "build";
    },
    buildStart() {
      model = null;
    },
    resolveId(id) {
      if (id === CONTENT_ID) {
        return RESOLVED_CONTENT_ID;
      }
      if (id === SEARCH_ID) {
        return RESOLVED_SEARCH_ID;
      }
      return null;
    },
    load(id) {
      if (id === RESOLVED_CONTENT_ID) {
        return createContentModule(getModel());
      }
      if (id === RESOLVED_SEARCH_ID) {
        return createSearchModule(getModel());
      }
      return null;
    },
    configureServer(server) {
      const sourceRoot = path.join(root, "source");
      server.watcher.add(sourceRoot);

      const onSourceChange = (fileName: string) => {
        const relative = path.relative(sourceRoot, fileName);
        if (
          !relative ||
          relative.startsWith("..") ||
          path.isAbsolute(relative) ||
          !isContentFile(fileName)
        ) {
          return;
        }

        invalidateVirtualModules(server);

        if (reloadTimer) {
          clearTimeout(reloadTimer);
        }
        reloadTimer = setTimeout(() => {
          server.ws.send({ type: "full-reload" });
        }, 60);
      };

      server.watcher.on("add", onSourceChange);
      server.watcher.on("change", onSourceChange);
      server.watcher.on("unlink", onSourceChange);
    },
  };
}
