import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import {
  EXTRA_UNICODE_RANGE_ARG,
  collectFontCharacters,
  sortedCharacters,
} from "./font-coverage.mjs";

/**
 * 生成自托管字体子集（F1 方案）。
 *
 * 与在线字库的分片方案不同，这里以官方完整可变 TTF 为源，按站点实际用到的
 * 字符生成少量 WOFF2：
 * - 每个字族 / 字形一个文件，保留可变字重轴；
 * - 只覆盖站点当前使用的字符与通用标点，缺失字符仍由本地回退字体承接；
 * - 开发/构建时由 scripts/font-automation.mjs 自动检查并按需重建；
 *   也可手动运行 npm run fonts:build 强制重建。
 *
 * 依赖：Python + `pip install -r scripts/requirements-fonts.txt`
 * 该脚本只在生成字体时运行，不会进入页面运行时。
 */

const PROJECT_ROOT = process.cwd();
const FONT_ASSETS = path.join(PROJECT_ROOT, "src", "assets", "fonts");
const FONTS_CSS = path.join(PROJECT_ROOT, "src", "styles", "fonts.css");
const COVERAGE_FILE = path.join(FONT_ASSETS, "subset-coverage.json");
const SOURCE_CACHE = path.join(os.tmpdir(), "malicendre-font-sources");
const CHARS_FILE = path.join(os.tmpdir(), "malicendre-font-chars.txt");
const PYTHON = process.env.PYTHON || (process.platform === "win32" ? "python" : "python3");

const SOURCE_FONTS = {
  cinzel: {
    fileName: "Cinzel[wght].ttf",
    url: "https://raw.githubusercontent.com/google/fonts/main/ofl/cinzel/Cinzel%5Bwght%5D.ttf",
  },
  cormorant: {
    fileName: "CormorantGaramond[wght].ttf",
    url: "https://raw.githubusercontent.com/google/fonts/main/ofl/cormorantgaramond/CormorantGaramond%5Bwght%5D.ttf",
  },
  "cormorant-italic": {
    fileName: "CormorantGaramond-Italic[wght].ttf",
    url: "https://raw.githubusercontent.com/google/fonts/main/ofl/cormorantgaramond/CormorantGaramond-Italic%5Bwght%5D.ttf",
  },
  "jetbrains-mono": {
    fileName: "JetBrainsMono[wght].ttf",
    url: "https://raw.githubusercontent.com/google/fonts/main/ofl/jetbrainsmono/JetBrainsMono%5Bwght%5D.ttf",
  },
  "noto-sans-sc": {
    fileName: "NotoSansSC[wght].ttf",
    url: "https://raw.githubusercontent.com/google/fonts/main/ofl/notosanssc/NotoSansSC%5Bwght%5D.ttf",
  },
  "noto-serif-sc": {
    fileName: "NotoSerifSC[wght].ttf",
    url: "https://raw.githubusercontent.com/google/fonts/main/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf",
  },
};

// font-weight 声明与之前的在线字体一致，避免默认字重渲染发生偏移。
const FACES = [
  {
    source: "cinzel",
    directory: "cinzel",
    fileName: "cinzel.woff2",
    family: "Cinzel",
    style: "normal",
    weight: "500 800",
  },
  {
    source: "cormorant",
    directory: "cormorant-garamond",
    fileName: "cormorant-garamond.woff2",
    family: "Cormorant Garamond",
    style: "normal",
    weight: "500 700",
  },
  {
    source: "cormorant-italic",
    directory: "cormorant-garamond",
    fileName: "cormorant-garamond-italic.woff2",
    family: "Cormorant Garamond",
    style: "italic",
    weight: "500",
  },
  {
    source: "jetbrains-mono",
    directory: "jetbrains-mono",
    fileName: "jetbrains-mono.woff2",
    family: "JetBrains Mono",
    style: "normal",
    weight: "400 700",
  },
  {
    source: "noto-sans-sc",
    directory: "noto-sans-sc",
    fileName: "noto-sans-sc.woff2",
    family: "Noto Sans SC",
    style: "normal",
    weight: "400 700",
  },
  {
    source: "noto-serif-sc",
    directory: "noto-serif-sc",
    fileName: "noto-serif-sc.woff2",
    family: "Noto Serif SC",
    style: "normal",
    weight: "500 900",
  },
];

async function fetchSourceFont(definition) {
  const destination = path.join(SOURCE_CACHE, definition.fileName);
  if (fs.existsSync(destination) && fs.statSync(destination).size > 0) {
    return destination;
  }

  console.log(`Downloading ${definition.fileName} ...`);
  let lastError;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    try {
      const response = await fetch(definition.url, {
        headers: { "User-Agent": "malicendre-local-font-builder" },
        signal: AbortSignal.timeout(120_000),
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const bytes = Buffer.from(await response.arrayBuffer());
      fs.mkdirSync(SOURCE_CACHE, { recursive: true });
      fs.writeFileSync(destination, bytes);
      return destination;
    } catch (error) {
      lastError = error;
      if (attempt < 4) {
        await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
      }
    }
  }

  throw new Error(`Could not download ${definition.url}: ${lastError?.message}`);
}

function writeFontsCss() {
  const header = [
    "/* ==========================================================",
    " * 自托管字体子集（由 scripts/build-fonts.mjs 生成）",
    " * 来源：Google Fonts 官方可变 TTF；按站点字符集子集化为 WOFF2",
    " * 许可：SIL Open Font License 1.1；副本位于 public/fonts/licenses/",
    " * ========================================================== */",
    "",
  ];

  const rules = FACES.flatMap((face) => [
    "@font-face {",
    `  font-family: "${face.family}";`,
    `  font-style: ${face.style};`,
    `  font-weight: ${face.weight};`,
    "  font-display: swap;",
    `  src: url("../assets/fonts/${face.directory}/${face.fileName}") format("woff2");`,
    "}",
    "",
  ]);

  fs.writeFileSync(FONTS_CSS, [...header, ...rules].join("\n"), "utf8");
}

async function main() {
  const pythonCheck = spawnSync(
    PYTHON,
    ["-c", "import fontTools, brotli"],
    { encoding: "utf8" },
  );
  if (pythonCheck.status !== 0) {
    throw new Error(
      "Python 字体子集工具不可用。请先运行：python -m pip install -r scripts/requirements-fonts.txt",
    );
  }

  fs.mkdirSync(FONT_ASSETS, { recursive: true });
  for (const directory of new Set(FACES.map((face) => face.directory))) {
    fs.rmSync(path.join(FONT_ASSETS, directory), {
      recursive: true,
      force: true,
    });
    fs.mkdirSync(path.join(FONT_ASSETS, directory), { recursive: true });
  }

  const characters = collectFontCharacters(PROJECT_ROOT);
  const sorted = sortedCharacters(characters).join("");
  fs.writeFileSync(CHARS_FILE, sorted, "utf8");

  const sourcePaths = {};
  for (const [key, definition] of Object.entries(SOURCE_FONTS)) {
    sourcePaths[key] = await fetchSourceFont(definition);
  }

  let totalBytes = 0;
  for (const face of FACES) {
    const outputPath = path.join(FONT_ASSETS, face.directory, face.fileName);
    const result = spawnSync(
      PYTHON,
      [
        "-m",
        "fontTools.subset",
        sourcePaths[face.source],
        `--text-file=${CHARS_FILE}`,
        `--unicodes=${EXTRA_UNICODE_RANGE_ARG}`,
        "--flavor=woff2",
        "--layout-features=*",
        `--output-file=${outputPath}`,
      ],
      { stdio: "inherit" },
    );
    if (result.status !== 0) {
      throw new Error(`fonttools subset failed for ${face.family} (${face.style}).`);
    }
    const bytes = fs.statSync(outputPath).size;
    totalBytes += bytes;
    console.log(
      `${face.family} ${face.style}: ${bytes.toLocaleString()} bytes`,
    );
  }

  writeFontsCss();
  fs.writeFileSync(
    COVERAGE_FILE,
    `${JSON.stringify({
      version: 1,
      description: "Character set baked into src/assets/fonts; regenerate with npm run fonts:build.",
      characters: sorted,
    }, null, 2)}\n`,
    "utf8",
  );

  console.log(
    `Wrote ${FACES.length} WOFF2 subset files, ${(totalBytes / 1024).toFixed(1)} KB total.`,
  );
}

await main();
