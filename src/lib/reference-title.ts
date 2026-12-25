export interface ReferenceTitleParts {
  title: string;
  anchorText: string;
}

export interface ReferenceHeader extends ReferenceTitleParts {
  tags: string[];
}

/**
 * 拆分“显示名”和“锚点原名”。
 *
 * 仅把末尾连续的半角括号组 `( … )` 当作隐藏的锚点区分信息：
 * - `技能(战斗)(施法)` → 显示 `技能`，原名不变
 * - `技能 (战斗)` → 显示 `技能`，括号前空白一并隐藏
 * - 全角括号、标题中间的括号以及嵌套括号保持原样
 */
export function splitReferenceTitle(raw: string): ReferenceTitleParts {
  const anchorText = raw.trim();
  let title = anchorText;

  while (true) {
    const next = title.replace(/\s*\([^()]*\)\s*$/, "");
    if (next === title || !next.trim()) {
      break;
    }
    title = next;
  }

  return { title: title.trim(), anchorText };
}

/**
 * 解析容器声明行的标题、区分后缀与末尾 `[标签]`（供 `card`、`feature`、`power-group`、`power` 共用）。
 *
 * 只把末尾连续的 `[标签]` 识别为标记，标题中间的方括号保持原样。
 */
export function parseReferenceHeader(raw: string): ReferenceHeader {
  let rest = raw.trim();
  const tags: string[] = [];
  const trailingTag = /\[([^\[\]]+)\]\s*$/;

  while (rest) {
    const match = rest.match(trailingTag);
    if (!match) {
      break;
    }

    tags.unshift(match[1].trim());
    rest = rest.slice(0, match.index).trim();
  }

  return { ...splitReferenceTitle(rest), tags };
}
