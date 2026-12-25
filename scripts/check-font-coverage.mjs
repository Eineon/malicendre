import fs from "node:fs";
import path from "node:path";
import {
  collectFontCharacters,
  sortedCharacters,
} from "./font-coverage.mjs";

const manifestPath = path.join(
  process.cwd(),
  "src",
  "assets",
  "fonts",
  "subset-coverage.json",
);

if (!fs.existsSync(manifestPath)) {
  console.error(
    "缺少字体覆盖清单；开发/构建时会自动生成，也可运行 `npm run fonts:build`。",
  );
  process.exit(1);
}

const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const covered = new Set(manifest.characters ?? "");
const required = collectFontCharacters(process.cwd());
const missing = sortedCharacters(
  new Set([...required].filter((character) => !covered.has(character))),
);

if (missing.length > 0) {
  console.error(
    `字体子集缺少 ${missing.length} 个新字符：${missing.join("")}\n` +
      "开发/构建时会自动重建；如果自动重建失败，请运行 `npm run fonts:build` 查看详细信息。",
  );
  process.exit(1);
}

console.log(`字体覆盖检查通过：${required.size} 个字符均有子集覆盖。`);
