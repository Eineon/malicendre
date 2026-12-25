# 自托管字体

本目录的 WOFF2 文件来自 Google Fonts 官方仓库的完整可变 TTF，
由 `scripts/build-fonts.mjs` 按站点实际字符集子集化后在本地托管，
不依赖运行时访问 Google Fonts。

| 字族 | 字重 / 样式 | 文件数 |
| --- | --- | ---: |
| Cinzel | 500–800 可变 | 1 |
| Cormorant Garamond | 500–700 可变 + 500 斜体 | 2 |
| JetBrains Mono | 400–700 可变 | 1 |
| Noto Sans SC | 400–700 可变 | 1 |
| Noto Serif SC | 500–900 可变 | 1 |

六个 WOFF2 合计约 1.2 MB。子集覆盖 `source/`、`src/` 与 `index.html` 中出现的字符，
加上通用 ASCII、CJK 标点与全角区段；覆盖清单保存在 `subset-coverage.json`。

`src/styles/fonts.css` 同样由脚本生成。`npm run dev` 与 `npm run build`
会通过 `scripts/font-automation.mjs` 自动检查字符覆盖与字体产物：
发现未覆盖的新字符或文件缺失时，会先自动重建子集。

首次使用或升级字体时，安装 Python 依赖：

```bash
python -m pip install -r scripts/requirements-fonts.txt
```

也可以手动检查覆盖或强制重建：

```bash
npm run fonts:build
npm run fonts:check
```

`fonts:check` 只检查当前子集是否覆盖全部站点字符；
`fonts:build` 会下载并缓存完整源字体到系统临时目录，再调用 `fonttools` 生成子集。
开发服务器会监听正文与界面源文件，新增字符后自动重建并刷新页面。
字体许可为 SIL Open Font License 1.1，原始许可副本位于 `public/fonts/licenses/`。
