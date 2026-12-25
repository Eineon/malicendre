import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { collectFontCharacters, sortedCharacters } from "./font-coverage.mjs";

const OUTPUT_FILES = [
  "cinzel/cinzel.woff2",
  "cormorant-garamond/cormorant-garamond.woff2",
  "cormorant-garamond/cormorant-garamond-italic.woff2",
  "jetbrains-mono/jetbrains-mono.woff2",
  "noto-sans-sc/noto-sans-sc.woff2",
  "noto-serif-sc/noto-serif-sc.woff2",
];
const WATCHED_EXTENSIONS = /\.(?:md|mdx|ts|tsx|css|html)$/i;

function fontPaths(projectRoot) {
  const assets = path.join(projectRoot, "src", "assets", "fonts");
  return {
    assets,
    manifest: path.join(assets, "subset-coverage.json"),
    css: path.join(projectRoot, "src", "styles", "fonts.css"),
  };
}

function readCoveredCharacters(manifestPath) {
  if (!fs.existsSync(manifestPath)) {
    return new Set();
  }

  try {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    return new Set(typeof manifest.characters === "string" ? manifest.characters : "");
  } catch {
    return new Set();
  }
}

/** Whether the current source needs characters or files missing from the subset. */
export function fontCoverageState(projectRoot = process.cwd()) {
  const paths = fontPaths(projectRoot);
  const covered = readCoveredCharacters(paths.manifest);
  const required = collectFontCharacters(projectRoot);
  const missing = sortedCharacters(
    new Set([...required].filter((character) => !covered.has(character))),
  );
  const missingFiles = OUTPUT_FILES.filter((relativePath) => {
    const fullPath = path.join(paths.assets, relativePath);
    return !fs.existsSync(fullPath) || fs.statSync(fullPath).size === 0;
  });
  if (!fs.existsSync(paths.css)) {
    missingFiles.push("src/styles/fonts.css");
  }
  return { missing, missingFiles, requiredCount: required.size };
}

/**
 * Check the generated subset against the current site text.
 * Returns true only when font files were actually regenerated.
 */
export function ensureFontSubsets(projectRoot = process.cwd(), { log = true } = {}) {
  const before = fontCoverageState(projectRoot);
  if (before.missing.length === 0 && before.missingFiles.length === 0) {
    return false;
  }

  if (log) {
    const reason =
      before.missing.length > 0
        ? `新增字符 ${before.missing.join("")}`
        : `字体产物缺失 ${before.missingFiles.join("、")}`;
    console.log(`[fonts] ${reason}，自动重建字体子集…`);
  }

  const script = path.join(projectRoot, "scripts", "build-fonts.mjs");
  const result = spawnSync(process.execPath, [script], {
    cwd: projectRoot,
    stdio: "inherit",
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    throw new Error(
      "字体子集生成失败。请确认已运行 `python -m pip install -r scripts/requirements-fonts.txt`。",
    );
  }

  const after = fontCoverageState(projectRoot);
  if (after.missing.length > 0 || after.missingFiles.length > 0) {
    throw new Error(
      `字体子集生成后仍缺少：${after.missing.join("") || after.missingFiles.join("、")}`,
    );
  }
  return true;
}

function isCharacterSource(projectRoot, file) {
  const relative = path
    .relative(projectRoot, path.resolve(projectRoot, file))
    .split(path.sep)
    .join("/");

  if (relative === "index.html") {
    return true;
  }
  if (!relative.startsWith("source/") && !relative.startsWith("src/")) {
    return false;
  }
  if (relative.startsWith("src/assets/") || relative === "src/styles/fonts.css") {
    return false;
  }
  return WATCHED_EXTENSIONS.test(relative);
}

/**
 * Vite plugin: checks on dev startup, watches text sources for new characters,
 * and ensures the subset is current before a production build.
 */
export function fontSubsetPlugin() {
  let projectRoot = process.cwd();
  let command = "serve";

  return {
    name: "malicendre-font-subsets",
    enforce: "pre",
    configResolved(config) {
      projectRoot = config.root;
      command = config.command;
    },
    buildStart() {
      if (command !== "build") {
        return;
      }
      if (ensureFontSubsets(projectRoot)) {
        console.log("[fonts] 字体子集已按最新内容自动更新。");
      }
    },
    configureServer(server) {
      let timer = null;
      let building = false;
      let pending = false;

      const rebuild = (reload) => {
        if (building) {
          pending = true;
          return;
        }
        building = true;
        try {
          const rebuilt = ensureFontSubsets(projectRoot);
          if (rebuilt) {
            console.log("[fonts] 字体子集已更新。");
            if (reload) {
              const payload = { type: "full-reload", path: "*" };
              if (typeof server.hot?.send === "function") {
                server.hot.send(payload);
              } else {
                server.ws.send(payload);
              }
            }
          }
        } catch (error) {
          server.config.logger.error(
            `[fonts] 自动重建字体子集失败：${error instanceof Error ? error.message : String(error)}`,
          );
        } finally {
          building = false;
          if (pending) {
            pending = false;
            schedule();
          }
        }
      };

      const schedule = () => {
        if (timer) {
          clearTimeout(timer);
        }
        timer = setTimeout(() => {
          timer = null;
          rebuild(true);
        }, 300);
      };

      rebuild(false);
      server.watcher.on("all", (event, file) => {
        if (
          (event === "add" || event === "change" || event === "unlink") &&
          isCharacterSource(projectRoot, file)
        ) {
          schedule();
        }
      });
      server.httpServer?.once("close", () => {
        if (timer) {
          clearTimeout(timer);
        }
      });
    },
  };
}
