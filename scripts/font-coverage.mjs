import fs from "node:fs";
import path from "node:path";

/**
 * 需要额外保留的通用字符区段：
 * - 基本拉丁字母、数字与可打印标点
 * - 不换行空格与通用标点（破折号、引号、省略号等）
 * - CJK 标点与全角字符
 */
export const EXTRA_UNICODE_RANGES = [
  [0x20, 0x7e],
  [0xa0, 0xa0],
  [0x2000, 0x206f],
  [0x3000, 0x303f],
  [0xff00, 0xffef],
];

export const EXTRA_UNICODE_RANGE_ARG =
  "U+0020-007E,U+00A0,U+2000-206F,U+3000-303F,U+FF00-FFEF";

const TEXT_EXTENSIONS = new Set([".md", ".mdx", ".ts", ".tsx", ".css", ".html"]);

function collectTextFiles(directory, files) {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      // 字体与第三方依赖不是页面内容来源。
      if (
        entry.name === "assets" &&
        path.basename(path.dirname(fullPath)) === "src"
      ) {
        continue;
      }
      collectTextFiles(fullPath, files);
      continue;
    }

    if (TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      files.push(fullPath);
    }
  }
}

export function sortedCharacters(characters) {
  return [...characters].sort(
    (left, right) => (left.codePointAt(0) ?? 0) - (right.codePointAt(0) ?? 0),
  );
}

/**
 * 收集站点可能渲染的字符：规则正文、UI 字符串、CSS 伪元素文本与 index.html。
 * 另外始终加入通用标点区段，保证动态生成的数字、标点与边缘符号有字形。
 */
export function collectFontCharacters(projectRoot = process.cwd()) {
  const files = [path.join(projectRoot, "index.html")];
  collectTextFiles(path.join(projectRoot, "source"), files);
  collectTextFiles(path.join(projectRoot, "src"), files);

  const characters = new Set();
  for (const file of files) {
    if (!fs.existsSync(file)) {
      continue;
    }
    for (const character of fs.readFileSync(file, "utf8")) {
      characters.add(character);
    }
  }

  for (const [start, end] of EXTRA_UNICODE_RANGES) {
    for (let codePoint = start; codePoint <= end; codePoint += 1) {
      characters.add(String.fromCodePoint(codePoint));
    }
  }

  return characters;
}
