/**
 * remark-directive 会把 `:关键词` 解析成 textDirective，
 * 导致 `[[pf1:关键词]]` 被拆成 `[[pf1` + 指令 + `]]`。
 *
 * 在 MDX 解析前把双中括号里的冒号转义成 `\:`：
 * 普通 Markdown 会还原成冒号文本，而 directive 语法不会命中。
 * 支持 pf1 / pf2 / dnd3；代码块和行内代码内部保持原样。
 */
export function escapeHuijiLinkColons(markdown: string): string {
  const lines = markdown.split(/\r?\n/);
  const output: string[] = [];
  let fence: string | null = null;
  let inlineTicks = 0;

  for (const line of lines) {
    if (fence) {
      output.push(line);
      const closingFence = new RegExp(
        `^\\s*${fence[0] === "`" ? "`" : "~"}{${fence.length},}\\s*$`,
      );
      if (closingFence.test(line)) {
        fence = null;
      }
      continue;
    }

    if (inlineTicks === 0) {
      const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
      if (fenceMatch) {
        fence = fenceMatch[1];
        output.push(line);
        continue;
      }
    }

    let result = "";
    let index = 0;

    while (index < line.length) {
      if (line[index] === "`") {
        let ticks = 1;
        while (line[index + ticks] === "`") {
          ticks += 1;
        }

        if (inlineTicks === 0) {
          inlineTicks = ticks;
        } else if (inlineTicks === ticks) {
          inlineTicks = 0;
        }

        result += line.slice(index, index + ticks);
        index += ticks;
        continue;
      }

      const candidate = line.slice(index);
      const prefix = candidate.match(/^\[\[(?:pf1|pf2|dnd3):/i)?.[0];
      if (inlineTicks === 0 && prefix) {
        result += `${prefix.slice(0, -1)}\\:`;
        index += prefix.length;
        continue;
      }

      result += line[index];
      index += 1;
    }

    output.push(result);
  }

  return output.join("\n");
}
