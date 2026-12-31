# 于卿之殒地生长的憎恨

**MALICENDRE** 是一套面向中文 **Pathfinder 1e** 房规的静态规则书网站。所有规则正文都保存在 `source/` 目录下；侧边栏、路由、页内目录、上一页 / 下一页和全文搜索都会在构建时自动生成，维护时只需专注写 Markdown。

- **视觉风格**：支持深色（绯红丝绒 × 做旧鎏金）与浅色（象牙剧目单 × 古铜）双主题，首次访问默认深色。
- **技术栈**：React 19、React Router 7、TypeScript 5、Vite 7、MDX 3、Tailwind CSS 3、MiniSearch 7，部署于 Cloudflare Workers。

---

## 当前内容一览

当前共收录 **3 个顶层规则页**、**6 个扩展系统页** 与 **13 个职业页**（全部为 `draft: false`，共 22 页）。根路径 `/` 自动跳转到「索引」；扩展系统页位于 `source/扩展系统/` 下，职业页位于 `source/职业/` 下并自动使用独立的职业页布局。

### 顶层规则页

| 文件 | 路由 | 内容 |
| --- | --- | --- |
| `source/0-索引.md` | `/索引` | 启用规则概览、章节导航、高频速查、建卡流程与升级路标 |
| `source/1-基础规则.md` | `/基础规则` | 规则与资源限制、创建角色、核心机制、职业与装备 |
| `source/2-追加资源.md` | `/追加资源` | 追加专长（一般 / 战斗 / 魔域）与追加天赋（武域 / 魔域） |

### 扩展系统

| 文件 | 路由 | 内容 |
| --- | --- | --- |
| `source/扩展系统/变奏者.md` | `/扩展系统/变奏者` | 基调、变奏模式、切换变奏、资源档位与磨损 |
| `source/扩展系统/混融源流.md` | `/扩展系统/混融源流` | 职业特性转换、混融天赋（特训 / 混职） |
| `source/扩展系统/狙击.md` | `/扩展系统/狙击` | 狙击难度、部位损伤、切断与治疗损伤 |
| `source/扩展系统/誓缚.md` | `/扩展系统/誓缚` | 制约、反噬、赠礼与誓缚变体 |
| `source/扩展系统/真语魔法.md` | `/扩展系统/真语魔法` | 真语魔域、真名、音节咏唱、音节标记与天赋 |
| `source/扩展系统/武术与灵能.md` | `/扩展系统/武术与灵能` | 武术武域、灵能魔域、武域武技与魔域异能、通用天赋 |

### 职业页

| 文件 | 路由 | 简介 |
| --- | --- | --- |
| `source/职业/调查员.md` | `/职业/调查员` | 基础职业 |
| `source/职业/浪客.md` | `/职业/浪客` | 枪手 + 游荡剑客合并职业 |
| `source/职业/灵师.md` | `/职业/灵师` | 女巫 + 萨满合并职业 |
| `source/职业/骑将.md` | `/职业/骑将` | 骑士 + 武士合并职业 |
| `source/职业/神卫.md` | `/职业/神卫` | 圣武士 + 反圣武士合并职业 |
| `source/职业/无羁者.md` | `/职业/无羁者` | 变形者重做 |
| `source/职业/侠客.md` | `/职业/侠客` | 基础职业 |
| `source/职业/先知.md` | `/职业/先知` | 基础职业 |
| `source/职业/吟游诗人.md` | `/职业/吟游诗人` | 基础职业 |
| `source/职业/游荡者.md` | `/职业/游荡者` | 盗贼 + 忍者合并职业 |
| `source/职业/游侠.md` | `/职业/游侠` | 游侠 + 杀手 + 猎人合并职业 |
| `source/职业/战士.md` | `/职业/战士` | 基础职业 |
| `source/职业/执行者.md` | `/职业/执行者` | 审判者 + 战斗祭司合并职业 |

---

## 快速开始

环境要求：**Node.js `^20.19.0` 或 `>=22.12.0`**（仓库提供 `.nvmrc` / `.node-version`，值为 `22`）。

```bash
npm install
npm run dev        # 启动本地开发服务器：http://127.0.0.1:5173
npm run build      # 类型检查并构建到 dist/
npm run preview    # 本地预览构建产物：http://127.0.0.1:4173
```

其他常用命令：

```bash
npm run typecheck    # 仅运行 TypeScript 类型检查
npm run fonts:check  # 检查自托管字体子集是否覆盖当前文本
npm run fonts:build  # 强制重建字体子集
```

> **关于字体**：站点使用自托管可变字体子集（Cinzel、Cormorant Garamond、Noto Sans SC、Noto Serif SC、JetBrains Mono）。`npm run dev` 与 `npm run build` 会自动检测新增字符并重建子集；如果环境中需要首次生成字体，请安装 Python 依赖（`pip install -r scripts/requirements-fonts.txt`）并保持联网。字体许可副本位于 `public/fonts/licenses/`。

---

## 项目结构

```text
source/                    规则正文（唯一内容源）
  扩展系统/                扩展规则分组（变奏者、混融源流、狙击、誓缚、真语魔法、武术与灵能）
  职业/                    职业页，自动启用独立职业页布局
scripts/                   字体覆盖检查、WOFF2 子集生成与 Vite 自动重建插件
public/fonts/licenses/     自托管字体的 OFL 许可副本
src/
  components/              MDX 内容组件、导航、搜索与通用 UI
  layouts/ pages/          站点外壳与文档页
  lib/
    routing/               源文件扫描、导航与虚拟内容模块
    extensions/            容器、站内引用、单位徽章等语法插件
    references/            交叉引用抽取、解析、保护与构建期校验
    search-index/          构建期纯文本抽取与 MiniSearch 客户端
    reference-anchors.ts / anchorable-arguments.ts
                           显式锚点解析与可锚定容器约束
    features.ts            职业特性与能力组的属性、等级及锚点规则
    markdown.ts            共享 Markdown 解析、标题锚点与公式处理
    nav-collapse.ts        侧边栏分组展开状态（当前路径有效，不跨页保留）
    theme.ts / drafts.ts   主题偏好与草稿过滤
  styles/                  设计令牌、基础排版、动效与组件样式
  assets/fonts/            自动生成的 WOFF2 子集与覆盖清单
vite.config.ts             构建配置（字体、内容模型与 MDX 插件）
wrangler.jsonc             Cloudflare Workers 配置（含 SPA 回退）
```

`source/` 是日常唯一需要维护的内容目录；`src/assets/fonts/`（含覆盖清单 `subset-coverage.json`）与 `src/styles/fonts.css` 由字体脚本生成，不要手改。

---

## 阅读体验

- **全文搜索**：按 `Ctrl + K`（macOS 为 `Cmd + K`）打开搜索框，支持中文分词、方向键选择、`Enter` 跳转与 `Esc` 关闭；标题与摘要参与加权匹配，结果按页面展示标题、分组与正文命中片段。
- **双主题切换**：右上角按钮随时在深色与浅色间切换，偏好会保存在浏览器本地；首次访问默认深色。支持 View Transitions 的浏览器会播放从按钮展开的追光转场，并遵循系统的“减少动态效果”设置。
- **智能目录与锚点**：桌面端右侧提供当前页目录并按滚动位置高亮，移动端提供可折叠目录与抽屉导航；桌面侧边栏与移动端抽屉共用同一份分组展开状态，只默认展开当前页面所在分组，切换页面时重置。跳转到位于折叠分组、折叠的特性/能力或未激活标签页中的锚点时，页面会自动展开或切换后滚动到位。
- **数学公式与代码高亮**：支持 KaTeX 行内/块级公式，以及常见代码块语法高亮。

---

## 写作与维护指南

### Frontmatter 与草稿

每个 `.md` / `.mdx` 页面顶部都需要 YAML frontmatter：

```yaml
---
title: 基础规则
order: 1
description: 页面摘要，可留空
draft: false
---
```

- `title` 会自动渲染为页面里唯一的 `<h1>`，正文标题请从 `##` 开始使用。
- `draft: true` 表示草稿：
  - 本地 `npm run dev` 时正常可见，并带有「草稿」标识；
  - 生产 `npm run build` 时会自动从侧边栏、路由、搜索和翻页中排除，直接访问对应 URL 会显示 404。

### 文件路径与路由

文件与目录路径会自动生成 URL，开头用于排序的数字前缀（如 `1-`、`2-`）会从路径中去掉：

- `source/1-基础规则.md` → `/基础规则`
- `source/2-追加资源.md` → `/追加资源`
- `source/扩展系统/狙击.md` → `/扩展系统/狙击`
- `source/职业/游侠.md` → `/职业/游侠`
- 新增普通页面时，直接放进 `source/` 根目录即可；
- 需要新分组时，创建 `source/<分组>/`；未提供 `_meta.json` 时直接使用文件夹名作为分组标题，可选放置该文件设置分组标题和顺序：
  ```json
  {
    "title": "扩展设定",
    "order": 4
  }
  ```

---

## 规则书扩展语法

除了标准 GFM Markdown（表格、列表、引用、删除线、代码块等），正文还支持以下专属写法。容器支持按需嵌套，例如 `:::details` 里放 `:::grid`，`:::grid` 里放 `:::card`，`:::card` 里放 `::::tabs` 或 `:::timeline`。

### 卡片与标记

```markdown
:::card 麒麟势 [战斗] [流派]
卡片正文，支持 **加粗**、`行内代码`、列表等 Markdown。
:::
```

- 标题可省略。
- 标题末尾连续的 `[标记]` 会渲染为右侧胶囊；正文中的 `[...]` 不受影响。
- 末尾的 `[EX]`、`[SU]`、`[SP]` 会自动渲染为古铜金 / 青蓝 / 绛红印章标签，且不参与 `[[名称]]` 链接匹配。

### 多栏网格

```markdown
:::grid 2
:::card 左侧内容
……
:::
:::card 右侧内容
……
:::
:::
```

列数可省略（默认 `2`，支持 `1–6` 列）；窄屏（`<768px`）自动回退为单列。

### 可折叠详情

```markdown
:::details 通用增量与偏移量计算公式
这里支持完整 Markdown：列表、表格、公式、卡片等。
:::
```

默认折叠，使用浏览器原生 `<details>/<summary>`，完整支持键盘操作。

### 标签页

外层使用至少四个冒号 `::::tabs`，内层使用三个冒号 `:::tab`：

```markdown
::::tabs
:::tab 面板一
面板一的内容……
:::

:::tab 面板二
面板二的内容……
:::
::::
```

支持点击和键盘 `←` / `→` 切换。非激活面板的内容仍可被搜索索引收录，也能被站内锚点自动切换后跳转。

### 职业页：特性与能力组

`source/职业/*.md` 下的页面会自动套用职业页布局：页面标题、简介与首个 `::::features` 之前的正文（例如核心特质、对照表和 `:::compat` 兼容说明）会放入顶部职业头卡；首个 features 及其后的内容按普通正文排版。

```markdown
:::compat
**变体**作为职业的可选变体保留……
:::

::::features{collapsed}
:::feature 制裁斩{lv=1 note="替换" replaces="制裁善良 / 制裁邪恶"}
特性正文，支持完整 Markdown……
:::

:::feature 居合斩{lv="5+" archetype="剑豪" note="调整" collapsed}
特性正文……
:::

::::power-group 炫技{archetype="剑豪"}
能力组的通用规则与资源说明……

:::power 大胆一击{lv="1"}
能力条目正文……
:::
::::
::::
```

- `::::features` 可加 `{collapsed}` 默认收起，不加则默认展开。
- `:::feature <名称>{...}` 支持的属性（均可省略、顺序不限）：`lv`、`note`、`replaces`、`archetype`、`collapsed`、`anchor`（自定义锚点，见下文）。
  - `lv` 为纯数字时显示为 `1级`，含其他字符（如 `5+`）时原样显示。
  - `note` 的 `调整` / `新增` / `替换` / `移除` 会自动套用琥珀 / 翠绿 / 紫 / 玫红配色。
- `:::power-group` 同样支持标题、末尾标记、`lv`、`note`、`archetype`；`:::power` 还支持 `replaces` 与 `collapsed`。特性与能力的 `collapsed` 会令条目默认收起。
- 存在 `archetype` 或能力组时，工具栏会自动提供筛选与计数：
  - **全部**：所有普通特性与能力组；
  - **基础**：不含 `archetype` 的普通特性与能力组；
  - **无 `archetype` 的能力组**：拥有独立组名筛选按钮，排在「基础」之后、变体名之前；
  - **变体 X**：同时筛选 `archetype` 为 X 的普通特性与能力组（`:::power` 条目级 `archetype` 仅作标记显示，不参与筛选）。
- 所有特性与能力条目标题末尾同样支持 `[EX]`、`[SU]`、`[SP]` 印章，且不会污染右侧目录。

### 行内数值徽章

使用 `:<unit>[<value>]` 在正文、卡片或表格中插入统一的数值样式：

```markdown
你基础拥有 :fp[2]，获得 :gp[1000] 与 :xp[500]。
等级为 :lv[5]，豁免难度 :dc[15]，需要强调时可用 :hp[10]{color="rose"}。
```

当前支持的单位（大小写不敏感）：

- **单位在后（`plain`）**：`hd`、`hp`、`sp`、`mp`、`xp`、`gp`、`rp`、`fp`（例：`:fp[2]` → `2FP`、`:fp[任意]` → `任意FP`）
- **单位在前（`prefix`）**：`cr`、`lv`、`la`、`ecl`、`bab`、`cl`、`cmb`、`cmd`、`msb`、`msd`、`ac`、`dc`、`dr`、`sr`（例：`:dc[15]` → `DC15`）

可选颜色覆盖：`{color="..."}`，支持 `amber`、`blue`、`emerald`、`rose`、`violet`、`cyan`、`orange`、`red`、`green`、`slate`。未登记的单位或裸 `:fp` 会保持原文显示。

### 规则提示框

```markdown
:::callout info 点数留存与重训机制
提示内容……
:::

:::callout warn 转换隔离与防蘸级规范
警示内容……
:::
```

`info` 显示为蓝/青色，`warn` 显示为琥珀/红橙色。标题可省略（默认显示「提示」或「注意」）。

### 等级解锁时间轴

```markdown
:::timeline
- LV5：获得*直觉闪避*。
- 觉醒：获得*特别效果*。
:::
```

每项首个**全角冒号 `：`** 前的文字会提取为节点旁的胶囊（`LV5` 等格式自动规范化），冒号后保留原有的行内格式；没有全角冒号的条目按普通项显示。

### 增强型数据表格

```markdown
:::data-table{title="职业特性转换表" filters="职业,类型"}
| 职业 | 特性 | 类型 |
| --- | --- | --- |
| 战士 | 武器训练 | 核心 |
| 法师 | 奥术学派 | 核心 |
:::
```

标题与筛选列也可以写成更紧凑的形式（`title` 只能二选一，不要同时在花括号内和末尾出现）：

- `:::data-table 职业`
- `:::data-table 关联属性,技能大类,类型`
- `:::data-table{filters="职业"} 职业特性转换表`
- `:::data-table 职业特性转换表{filters="职业,FP"}`

内置功能包括：实时搜索与高亮、多列筛选（每个标签按「包含 → 排除 → 清除」循环；包含条件可跨列切换「全部满足 / 任一满足」，排除条件始终生效）、智能数值排序（识别 `1级`、`LV5`、`3.5点` 等）、收起 / 展开、舒适 / 紧凑行高切换、粘性表头与空状态一键重置。

### 站内交叉引用与同名选择

使用 `[[#名称]]` 跳转到全站页面标题（普通页与职业页的 h1）、h2–h4 标题、`:::card`、特性、能力组、能力条目，以及显式设置了锚点的标签页、详情、提示框和数据表（也可省略 `#` 写作 `[[名称]]` 作为兜底语法）；用 `|` 自定义显示文字：

```markdown
[[#基础规则]]
[[#爪牙]]
[[#技能|技能整合表]]
[[破坏之爪]]
```

- **隐藏区分后缀**：名称末尾连续的半角括号组不会显示，只用于区分重名锚点（例如 `技能(战斗)(高级)` 在页面、目录与选择器中显示为 `技能`，仍可用完整原名 `[[#技能(战斗)(高级)]]` 或简名 `[[#技能]]` 引用，也能被搜索搜到）。全角括号、标题中间的括号和嵌套括号会正常显示。
- **同名选择器**：命中唯一目标时直接跳转；命中多个目标时，点击会弹出选择器，只显示“页面 › 上级标题 › 目标名”的面包屑路径（支持方向键、`Enter` 与 `Esc`）。
- **断链保护**：找不到任何匹配目标时，开发模式会在终端警告，生产构建会直接报错。

### 自定义锚点

阅读目标可以在标题末尾用 `{anchor="id"}` 指定显式锚点：

```markdown
:::tab 无名之物{anchor="无名之物"}
面板内容……
:::

:::details 计算方式{anchor="damage-calc"}
……
:::
```

- `tab`、`details`、`callout`、`data-table` 默认不生成锚点，只有显式 `anchor` 后才可被引用。
- `card`、`feature`、`power-group`、`power` 仍保留自动锚点，显式 `anchor` 会覆盖该目标的 DOM id。
- 无标题的 `card` 设置显式 `anchor` 时会使用兜底标题“卡片”并保留锚点；`card`、`tab`、`details`、`callout` 的标题末尾属性块只接受 `anchor`，混入其他属性会在构建时报错。
- 锚点 id 只能使用中文、字母、数字、连字符和下划线，且同一页内不能与标题或其他锚点重名；冲突会在构建时报错。
- 自定义 id 与原标题都可引用：`[[#无名之物]]` 或 `[[#damage-calc]]` 均可命中；显式锚点不会改变显示标题。
- 布局壳（`grid`、`tabs`、`timeline`、`features`、`compat`）不支持显式锚点。

### 灰机 Wiki 外链

```markdown
[[pf1:战斗耐力]]
[[pf1:战斗耐力|战斗耐力词条]]
[[pf2:敌对动作]]
[[dnd3:超态变化]]
```

会自动生成指向 PF1e（`pf1.huijiwiki.com`）、PF2e（`pf2.huijiwiki.com`）或 DND3R（`dnd3r.huijiwiki.com`）灰机维基的新标签页外链；行内代码与代码块中的写法不会被转换。

---

## 部署到 Cloudflare Workers

站点使用 Cloudflare Workers 的静态资源托管与 GitHub 集成自动部署。

1. 将仓库推送到 GitHub（提交 `source/`、`src/`、`wrangler.jsonc` 等）。
2. 在 Cloudflare Dashboard 进入 **Workers & Pages** → **Create** → **Worker** → **Connect to Git**，选择本仓库与生产分支（通常为 `main`）。
3. 填写构建配置：
   - **Build command**：`npm run build`
   - **Deploy command**：`npx wrangler deploy`
   - **Root directory**：留空
   - **环境变量**：建议添加 `NODE_VERSION = 22`
4. 确认 `wrangler.jsonc` 中的 `name` 与 Dashboard 上的 Worker 名称一致（当前为 `malicendre`）。
5. 保存并部署；之后每次推送到生产分支都会自动构建与发布。

> **注意**：SPA 子路由回退已由 `wrangler.jsonc` 中的 `"not_found_handling": "single-page-application"` 负责。请勿添加 `public/_redirects`，否则 Cloudflare Workers 静态资源会报错。

---

## 常见问题

**新增页面后没有出现？**\
确认文件放在 `source/` 下、扩展名为 `.md` 或 `.mdx` 且包含合法的 `---` frontmatter。生产环境需要重新构建部署。

**生产构建里还能看到草稿？**\
确认运行的是 `npm run build`，并且 frontmatter 中 `draft: true` 是 YAML 布尔值（不要加引号）。

**在 Windows 网络盘上运行 `npm run dev` 偶尔报错？**\
`vite.config.ts` 已开启轮询监听并忽略编辑器临时文件，一般可稳定运行；若仍偶发占用，重新启动 dev 服务即可。

**Cloudflare 构建报 Node 版本不兼容？**\
在 Workers 构建环境变量中设置 `NODE_VERSION=22` 后重新部署。

**想修改站点名称怎么办？**\
修改 `src/lib/site.ts` 中的 `SITE_NAME` / `SITE_SUBTITLE`，并同步更新 `index.html`、`package.json` 与本 README。

---

## 许可协议

本仓库的原创内容与代码均采用 [CC BY-NC-SA 4.0](LICENSE)（署名-非商业性使用-相同方式共享 4.0 国际）许可协议授权。

- **可以**：复制、转载、修改、再创作，用于非商业用途；
- **须署名**：注明作者 ネオン様 (Eineon) 与来源链接，并说明是否作出修改；
- **须同协议**：演绎作品必须以相同的 CC BY-NC-SA 4.0 分发；
- **不得**：用于商业目的。

转载时建议附上：

```text
本作品《于卿之殒地生长的憎恨》房规由 ネオン様 (Eineon) 创作，
采用 CC BY-NC-SA 4.0 许可协议授权。
来源：https://github.com/Eineon/malicendre
```
