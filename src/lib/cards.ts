import GithubSlugger from "github-slugger";
import type { CardAnchor } from "./routing/types";

interface CardHeader {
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

const CARD_OPEN = /^:::\s*card(?:\s+(.*?))?\s*$/i;
const FENCE_OPEN = /^\s*(`{3,}|~{3,})/;

interface CardTitle {
  title: string;
  line: number;
}

/**
 * 按源文件行序抽取 :::card 的标题，跳过代码围栏内的伪卡片。
 *
 * 这里不复用 remark-directive 解析，因为 scan 阶段拿到的是未经
 * sourceExtensions 转换的原始 Markdown；按容器语法同样的行首规则
 * 扫描即可保证与渲染阶段顺序一致。
 */
function collectCardTitles(markdown: string): CardTitle[] {
  const lines = markdown.split(/\r?\n/);
  const cards: CardTitle[] = [];
  let fence: string | null = null;

  for (const [index, line] of lines.entries()) {
    if (fence) {
      const closingFence = new RegExp(
        `^\\s*${fence[0] === "`" ? "`" : "~"}{${fence.length},}\\s*$`,
      );
      if (closingFence.test(line)) {
        fence = null;
      }
      continue;
    }

    const fenceMatch = line.match(FENCE_OPEN);
    if (fenceMatch) {
      fence = fenceMatch[1];
      continue;
    }

    const match = line.match(CARD_OPEN);
    const { title } = parseCardHeader(match?.[1] ?? "");
    if (title) {
      cards.push({ title, line: index + 1 });
    }
  }

  return cards;
}

/**
 * 卡片锚点统一使用 card- 前缀，避免与标题 id 冲突。
 * 同一 slugger 内的重名卡片会依次得到 card-x、card-x-1。
 */
export function cardAnchorId(
  title: string,
  slugger: GithubSlugger,
): string {
  return slugger.slug(`card-${title}`);
}

export function buildCardAnchors(markdown: string): CardAnchor[] {
  const slugger = new GithubSlugger();

  return collectCardTitles(markdown).map(({ title }) => ({
    id: cardAnchorId(title, slugger),
    title,
  }));
}
