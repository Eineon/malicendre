import mdx from "@mdx-js/rollup";
import react from "@vitejs/plugin-react";
import rehypeKatex from "rehype-katex";
import rehypeHighlight from "rehype-highlight";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { defineConfig } from "vite";
import { fontSubsetPlugin } from "./scripts/font-automation.mjs";
import { sourceExtensionsPlugin } from "./src/lib/extensions";
import { remarkRuleContainers } from "./src/lib/extensions/containers";
import { remarkInlineLinks } from "./src/lib/extensions/remark-links";
import { remarkUnitBadges } from "./src/lib/extensions/remark-units";
import {
  remarkHeadingIds,
  remarkPromoteDisplayMath,
} from "./src/lib/markdown";
import { malicendreContentPlugin } from "./src/lib/routing/vite-plugin";

export default defineConfig({
  plugins: [
    fontSubsetPlugin(),
    sourceExtensionsPlugin(),
    mdx({
      // .md 保持普通 Markdown 格式；:::card 由 remark-directive 解析后
      // 在 AST 层注入 MDX 组件节点，因此正文中的 { } 不会被当成 JSX。
      remarkPlugins: [
        remarkMath,
        remarkPromoteDisplayMath,
        remarkDirective,
        remarkRuleContainers,
        remarkUnitBadges,
        remarkInlineLinks,
        remarkGfm,
        remarkHeadingIds,
      ],
      rehypePlugins: [
        [
          rehypeKatex,
          {
            throwOnError: false,
            strict: "ignore",
          },
        ],
        [
          rehypeHighlight,
          {
            detect: false,
            ignoreMissing: true,
          },
        ],
      ],
    }),
    react(),
    malicendreContentPlugin(),
  ],
  server: {
    host: "127.0.0.1",
    port: 5173,
    watch: {
      // 工作区可能位于 Windows 网络盘/虚拟盘，原生 fs.watch 在编辑器
      // 使用临时目录原子写入时会抛 EBUSY；轮询更稳定，项目体量很小。
      usePolling: true,
      interval: 250,
      ignored: [
        "**/.git/**",
        "**/node_modules/**",
        "**/test-results/**",
        "**/*.tmpdir/**",
        "**/.*.tmpdir/**",
        "**/*.tmp",
      ],
    },
  },
  preview: {
    host: "127.0.0.1",
    port: 4173,
  },
});
