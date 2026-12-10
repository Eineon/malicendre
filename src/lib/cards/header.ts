export interface CardHeader {
  title: string;
  tags: string[];
}

/**
 * 解析 :::card 声明行的标题与标记。
 *
 * 标记写在标题末尾，例如：
 *   :::card 元素之拳 [战斗]
 *   :::card 麒麟势 [战斗] [流派]
 * 只把末尾连续的 [标签] 识别为标记，标题中间的方括号保持原样。
 */
export function parseCardHeader(raw: string): CardHeader {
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

  return { title: rest, tags };
}
