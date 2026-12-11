# 于卿之殒地生长的憎恨

从 `source/` 下的 Markdown 文件树自动构建的规则书网站。侧边栏、路由、TOC、上一页/下一页和搜索索引都在构建时生成，不维护手写导航表。

书名「于卿之殒地生长的憎恨」，工程代号 `MALICENDRE`（页头小字副题，仅作识别用）。

技术栈：React + Vite + TypeScript、MDX（`@mdx-js/rollup`）、Tailwind CSS + `@tailwindcss/typography`、MiniSearch + `Intl.Segmenter`。

当前内容为 **4 个文件、0 个子文件夹**：

```text
source/
  0-索引.md         7 KB
  1-基础规则.md    58 KB
  2-扩展规则.md    54 KB
  3-追加资源.md     1 KB
```

---

## 快速开始

要求 Node.js `^20.19.0` 或 `>=22.12.0`（仓库带 `.nvmrc` / `.node-version`，值为 22）。

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run build      # 类型检查 + 生产构建，输出 dist/
npm run preview    # 本地预览 dist，http://127.0.0.1:4173
```

---

## 目录结构

```text
index.html                     站点标题、描述、首屏主题脚本
public/
  favicon.svg                  盘蛇徽标（随系统深浅色切换填充色）
source/                        规则正文，站点唯一的内容来源
src/
  components/
    mdx/                       MDX 渲染组件（容器、表格、站内/外链）
    navigation/                侧边栏与目录（桌面 + 移动端）
    ui/                        通用 UI（徽标、图标、主题、搜索对话框）
  layouts/                     站点外壳
  lib/
    routing/                   文件系统扫描、导航树、虚拟模块插件
    search-index/              构建期纯文本索引 + 浏览器端 MiniSearch
    wiki-links/                链接语法、抽取、解析与构建期校验
    extensions/                扩展语法与 MDX 组件注册表
    cards.ts                   卡片标题解析与锚点生成
    markdown.ts                Markdown/MDX 解析器、标题与公式插件
    drafts.ts                  草稿过滤唯一入口
    site.ts                    书名与副题的唯一来源
  pages/
  styles/global.css
vite.config.ts
wrangler.jsonc                 Cloudflare Workers 部署配置（含 SPA 回退）
```

四个页面对应：

| 文件 | 页面 | 路由 | 内容 |
| --- | --- | --- | --- |
| `source/0-索引.md` | 索引 | `/索引` | 全书目录、高频速查、建卡流程与升级节点 |
| `source/1-基础规则.md` | 基础规则 | `/基础规则` | 启用/禁用资源、限制资源、专长改革、生物、创建角色、核心机制、职业 |
| `source/2-扩展规则.md` | 扩展规则 | `/扩展规则` | 变奏者、混融源流、誓缚、狙击 |
| `source/3-追加资源.md` | 追加资源 | `/追加资源` | 追加专长、魔域专长 |

根路径 `/` 自动跳转到第一页「索引」。侧边栏扁平显示 4 项，上一页/下一页按 `order` 串联。

---

## 内容维护

### 页面 frontmatter

每个 `.md` / `.mdx` 页面顶部必须有：

```yaml
---
title: 基础规则
order: 1
description: 页面摘要，可留空
draft: false
---
```

页面标题自动渲染为页面里唯一的 `<h1>`。正文标题使用 `##`（章）和 `###`（节），章节编号保留在标题文本里：

```markdown
## 规则

### 爪牙
```

### 路由

文件路径自动生成路由，文件名开头的数字前缀会从 URL 中移除：

| 文件 | 路由 |
| --- | --- |
| `source/1-基础规则.md` | `/基础规则` |
| `source/2-扩展规则.md` | `/扩展规则` |

新增页面时：

- 直接放进 `source/` 根目录，路由为 `/<文件名去数字前缀>`；
- 如需重新分组，放进 `source/<分组>/`，可选 `_meta.json` 设置分组名与顺序；
- 不需要改 `src/` 里的任何路由配置。

---

## 扩展语法与 Markdown 支持

### 卡片容器

```markdown
:::card 标题（可省略）
卡片内容，支持 **强调**、`行内代码`、列表等普通 Markdown。
:::
```

### 卡片标记

在 `:::card` 标题末尾追加 `[标记]`，可以写多个：

```markdown
:::card 元素之拳 [战斗]
……
:::

:::card 麒麟势 [战斗] [流派]
……
:::
```

标记会渲染成标题右侧的小胶囊；只解析标题末尾连续的 `[标记]`，正文里的 `[功能]`、`[打击]` 等用法保持原样。卡片标题本身仍是 `[[标题]]` 链接的目标。

### 多栏网格容器

`:::grid` 的列数可省略，默认 2 列，支持 1–6 列：

```markdown
:::grid 2
:::card 左侧卡片
左侧内容
:::
:::card 右侧卡片
右侧内容
:::
:::
```

桌面端按指定列数并排，卡片等高；`<768px` 时自动回退为单列。内部支持嵌套 `:::card`、`:::details`。

### 可折叠详情容器

```markdown
:::details 通用增量与偏移量计算公式
这里支持完整 Markdown：标题、列表、表格、公式、卡片等。
:::
```

使用原生 `<details>/<summary>`，默认折叠。样式与卡片一致。

### 站内标题链接

用 `[[#标题]]` 跳转到当前页面或其它页面的 h2 / h3 / h4 标题，或用 `[[#标题|显示文字]]` 自定义链接文字：

```markdown
同页跳转：[[#爪牙]]
跨文件跳转：[[#混融源流]]
别名显示：[[#技能|技能整合表]]
```

解析规则：

1. 先在当前页面查找同名标题；
2. 当前页没有时，在全站可见页面中查找；只有唯一匹配才跨文件跳转；
3. 找不到，或同名标题出现多次时：开发模式在终端警告，生产构建直接失败；
4. 链接文字默认显示目标标题，写了 `|` 时显示别名；所属页面和完整上下文放在 `<a>` 的 `title` 属性里；
5. 如果目标标题在折叠的 `:::details` 内，跳转时会自动展开再滚动。

匹配的是标题的纯文本，不含 Markdown 标记；如果标题里带编号，链接里也要写完整编号。链接可以出现在卡片、网格和详情容器内部。

### 卡片标题链接

用 `[[卡片标题]]` 跳转到 `:::card` 容器的标题，同样支持 `[[卡片标题|显示文字]]`：

```markdown
[[灵能兼修]]
[[破坏之爪|破坏之爪专长]]
```

- 只在带标题的 `:::card` 中匹配，`:title` 后的纯文本即目标；
- 解析顺序与标题链接一致：当前页优先，其次全站唯一匹配；
- 卡片锚点 id 为 `card-<标题>`（同页重名时依次加 `-1`、`-2`），跳转时按 `scroll-margin-top` 避开页头；
- 卡片在折叠的 `:::details` 内时，同样会自动展开再滚动；
- 卡片标题链接与 `[[#标题]]`、`[[pf1:关键词]]`、`[[pf2:关键词]]` 语法互不冲突。

### 灰机 Wiki 外链

用 `[[pf1:关键词]]` 跳转到 PF1e 灰机维基（`pf1.huijiwiki.com`），用 `[[pf2:关键词]]` 跳转到 PF2e 灰机维基（`pf2.huijiwiki.com`）：

```markdown
[[pf1:战斗耐力]]
[[pf1:战斗耐力|战斗耐力词条]]
[[pf2:敌对动作]]
```

渲染为：

- PF1e：`https://pf1.huijiwiki.com/wiki/` + `encodeURIComponent(关键词)`
- PF2e：`https://pf2.huijiwiki.com/wiki/` + `encodeURIComponent(关键词)`
- 新标签页打开，带 `rel="noopener noreferrer"`
- 链接后显示一个轻量外链图标
- 行内代码与代码块中的 `[[pf1:...]]` / `[[pf2:...]]` 保持原样，不会被转换成链接
- 与 `[[#标题]]` 站内链接语法互不冲突
- 旧的 `[[pf:...]]` 写法已移除，内容已统一迁移为 `[[pf1:...]]`

实现位置：`src/lib/extensions/remark-links.ts`、`src/components/mdx/links.tsx`、`src/lib/wiki-links/protect.ts`。

### 实现位置

- 源语法与 AST 节点转换：`src/lib/extensions/containers.ts`
- 站内链接解析：`src/lib/extensions/remark-links.ts`、`src/lib/wiki-links/`、`src/lib/cards.ts`
- 渲染组件：`src/components/mdx/blocks.tsx`（RuleCard / RuleGrid / RuleDetails）、`src/components/mdx/links.tsx`（WikiLink）
- 构建期校验：`src/lib/wiki-links/validate.ts`
- MDX 组件映射：`src/lib/extensions/mdx-components.tsx`

容器可以互相嵌套，例如 `:::details` 内放 `:::grid`，`:::grid` 内放 `:::card`。

### 普通 GFM

表格、代码块、引用、有序/无序列表、任务列表、删除线、行内代码、链接均使用标准 Markdown。代码块用 `rehype-highlight` 在构建时高亮，未知语言按纯文本处理，不报错。

---

## 草稿机制

草稿过滤集中在 `src/lib/drafts.ts`，并只在构建内容模型时执行一次。

- `npm run dev`：`draft: true` 的页面正常出现在侧边栏、路由、搜索和翻页中，页面头部显示「草稿」标识。
- `npm run build`：草稿页从侧边栏、路由注册、懒加载组件、MiniSearch 索引、上一页/下一页全部排除，也不会生成对应 JS chunk；直接访问草稿 URL 会渲染 404 页面。

当前 4 个页面全部为 `draft: false`。

---

## 搜索：MiniSearch + 中文分词

构建时从每页抽取 `title + description + 正文纯文本`，生成 `virtual:malicendre-search-index`；浏览器端用 MiniSearch 建索引。中文分词在 `src/lib/search-index/client.ts` 中显式使用 `Intl.Segmenter`。

搜索 UI 独立在 `src/components/ui/SearchDialog.tsx`，支持 `Ctrl/Cmd + K`、方向键选择、Enter 打开、Esc 关闭。结果展示页面标题、命中片段和所属分组（无分组时显示「规则书」）。

由于内容只有 4 页，搜索结果按整页返回，不细分到小节。

---

## 排版、主题与红线

| 红线 | 实现 |
| --- | --- |
| 正文行宽 | `.doc-body` / `.article-prose` 最大宽度 800px 并水平居中 |
| 正文行高 | 1.75 |
| 标题层级 | h1：`clamp(2rem, 1.5rem + 1.4vw, 2.5rem)` / 800；h2：1.625rem / 700；h3：1.25rem / 600 |
| 表格 | 表头背景、`border-bottom`、12px 16px 内边距；超过 4 列自动切换为宽表模式，在容器内横向滚动 |
| 引用 | 左侧 3px 强调色边框 + 轻微背景，无大引号装饰 |
| 代码块 | 构建时语法高亮；浅色/深色各有独立 token 颜色 |
| 主题 | 浅色/深色切换，localStorage 记忆、跟随系统首次偏好；内联脚本避免首屏闪烁 |
| 中文字体 | 显式声明 `Noto Sans SC` / `Source Han Sans SC` / `PingFang SC` / `Microsoft YaHei` 等回退 |
| 禁止项 | 无渐变背景、无 emoji 图标、正文/标题/列表不居中、无装饰性插图；间距统一使用 4/8/12/16/24/32 等尺度 |
| 动效 | 120–240ms；抽屉 240ms；`prefers-reduced-motion` 下关闭 |
| 侧边栏 | 280px，低对比文字与浅色选中背景；`<1024px` 折叠为抽屉 |
| TOC | `sticky`，滚动监听当前标题并高亮；`<1280px` 替换为可折叠的移动端目录 |

字体栈不依赖外部字体请求，因此线上不会因为字体 CDN 产生 404。

### 页头与徽标

- 左上角是页头唯一的身份区：盘蛇徽标 + 书名 + `MALICENDRE` 小字副题。
- 书名使用衬线体、700 字重、`0.14em` 字距；`<640px` 降为 15px / `0.02em`，`<900px` 隐藏副题。
- 徽标是单色 `currentColor` 的 inline SVG（`src/components/ui/Icons.tsx`），随主题继承强调色；`public/favicon.svg` 是同一图形的独立副本，用 `prefers-color-scheme` 切换填充色。

### 本站身份的唯一来源

书名与副题集中在 `src/lib/site.ts`：

```ts
export const SITE_NAME = "于卿之殒地生长的憎恨";
export const SITE_SUBTITLE = "MALICENDRE";
```

改名只需改这里，再同步 `index.html` 的 `<title>` / `meta description`、`package.json` 和本 README。

### 主题键迁移

主题偏好键已从 `rulebook-theme` 迁到 `malicendre-theme`。首屏脚本与 `src/lib/theme.ts` 都会先读新键，读不到时回退读取旧键并就地迁移，老访客不会丢失深浅色设置。

---

## Cloudflare Workers 部署（GitHub 集成）

站点以 Cloudflare Worker（静态资源）的形式部署，走 Dashboard 的 Workers Builds GitHub 集成，不需要 GitHub Actions，也不需要在本地运行部署命令。

### 一次性设置

1. 把项目推送到 GitHub 仓库（`source/`、`src/`、`wrangler.jsonc` 等全部提交）。
2. 登录 Cloudflare Dashboard → **Workers & Pages** → **Create** → **Worker** → **Connect to Git**，选择该仓库与生产分支（通常是 `main`）。
3. 构建设置填写：
   - Build command：`npm run build`
   - Deploy command：`npx wrangler deploy`（Dashboard 默认值）
   - Root directory：留空（仓库根目录）
4. 环境变量建议加 `NODE_VERSION = 22`；仓库里的 `.nvmrc` / `.node-version` 已声明 22。
5. 点击 **Save and Deploy**。首次构建会执行 `npm ci` → `npm run build` → `npx wrangler deploy`。
6. 之后每次 `git push` 到生产分支都会自动重新构建与部署。

`wrangler.jsonc` 里的 `name` 必须与 Dashboard 上的 Worker 名称一致（当前为 `malicendre`），否则 `wrangler deploy` 会另外建一个 Worker。

`wrangler` 已固定在 `devDependencies`（4.171.0）并写入 `package-lock.json`：CI 的 `npm ci` 会随依赖一起安装，`npx wrangler deploy` 直接使用本地版本，不再每次临时下载，也不会出现版本漂移。`wrangler.jsonc` 同时显式声明了 `workers_dev: true`（未绑定自定义域名，保留 workers.dev 入口）与 `preview_urls: false`（不做版本预览），避免 Wrangler 默认值变更时出现部署警告或行为变化。

### 部署后的 URL

- 生产 URL：`https://<worker 名>.<子域>.workers.dev`
- 自定义域名：Worker → **Settings → Domains & Routes**。

### SPA 子路由

`wrangler.jsonc` 中：

```jsonc
"assets": {
  "directory": "./dist",
  "not_found_handling": "single-page-application"
}
```

未匹配到静态文件的请求会返回 `dist/index.html`（200 OK），因此直接访问 `/扩展规则` 并刷新，React Router 仍能正常渲染。

> **不要再放 `public/_redirects`。** `/* /index.html 200` 是 Cloudflare Pages 的写法；在 Workers 静态资源里它会被判定为无限循环（`Invalid _redirects configuration ... [code: 100324]`，因为 `/index.html` 会被归一化回 `/`，再次命中 `/*`），部署会直接失败。SPA 回退只由上面的 `not_found_handling` 负责。

---

## 本地验收

已在本地实际验证：

- `source/` 下只有 4 个 `.md`、没有子文件夹；侧边栏 4 项、无分组。
- 根路径 `/` 自动跳转到「索引」；上一页/下一页按 4 页顺序工作。
- `npm run build` 通过类型检查并生成 4 个页面 chunk。
- 390px 下索引页无横向溢出；`:::details` 折叠容器可展开。
- 子路由 `/扩展规则` 直接打开并刷新正常；控制台无错误、无失败请求、无 404 资源。
- 375px：9 字书名与搜索/主题按钮同排不重叠（页头 182px，无横向溢出），正文按 343px 正常换行。
- 深色/浅色切换后徽标、正文、代码、侧边栏对比度正常。

---

## 许可协议

本仓库的原创内容与代码（房规正文、站点源码、文档与配置）均采用
[CC BY-NC-SA 4.0](LICENSE)（署名-非商业性使用-相同方式共享 4.0 国际）许可协议授权。

- **可以**：复制、转载、修改、再创作，用于非商业用途；
- **须署名**：注明作者 ネオン様 (Eineon) 与来源链接，并说明是否作出修改；
- **须同协议**：您的演绎作品必须以相同的 CC BY-NC-SA 4.0 分发；
- **不得**：用于商业目的。

转载时建议附上：

```text
本作品《于卿之殒地生长的憎恨》房规由 ネオン様 (Eineon) 创作，
采用 CC BY-NC-SA 4.0 许可协议授权。
来源：https://github.com/Eineon/malicendre
```

---

## 常见问题

**新增页面后没有出现？**  
开发模式会检测 `source/` 的增删改并整页刷新；生产环境必须重新构建/部署。确认扩展名是 `.md` 或 `.mdx`，frontmatter 使用 `---` 包围。

**生产构建里还能看到草稿？**  
检查是否运行的是 `npm run build`，并确认 `draft: true` 是 YAML 布尔值。草稿过滤只允许在 `src/lib/drafts.ts` 中扩展。

**中文搜索没有命中？**  
浏览器需要支持 `Intl.Segmenter`。搜索按词切分，建议搜「先攻」「格挡」「魔域」这类关键词而不是过长整句。

**Windows 网络盘上 dev 服务偶尔崩溃？**  
`vite.config.ts` 已为 `server.watch` 开启轮询并忽略编辑器临时目录，避免原子写入临时目录触发 `EBUSY`。项目体量很小，轮询开销可忽略。

**Cloudflare 构建报 Node 版本错误？**  
在 Workers 构建的环境变量中设置 `NODE_VERSION=22`，然后重新部署。

**改了书名，哪里会跟着变？**  
`src/lib/site.ts` 驱动页头、页面标题、404 页标题；`index.html`、`package.json`、本 README 需要手动同步。
