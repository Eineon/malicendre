import type { MDXComponents } from "mdx/types";
import {
  MarkdownTable,
  RulePower,
  RulePowerGroup,
  RuleCard,
  RuleCallout,
  RuleClassLead,
  RuleCompat,
  RuleDataTable,
  RuleDetails,
  RuleFeature,
  RuleFeatures,
  RuleGrid,
  RuleTab,
  RuleTabs,
  RuleTimeline,
  UnitBadge,
} from "../../components/mdx/blocks";
import { HuijiWikiLink, ReferenceLink } from "../../components/mdx/links";

/**
 * MDX 组件注册表。
 *
 * 源文件扩展（如 :::card）在这里映射到真正的 React 组件；
 * 搜索 UI、侧边栏与目录不依赖这些组件，避免 prose 样式渗透。
 */
export const mdxComponents: MDXComponents = {
  RuleCard,
  RuleGrid,
  RuleDetails,
  RuleClassLead,
  RuleCompat,
  RuleFeatures,
  RuleFeature,
  RulePowerGroup,
  RulePower,
  RuleCallout,
  RuleTimeline,
  RuleTabs,
  RuleTab,
  RuleDataTable,
  UnitBadge,
  ReferenceLink,
  HuijiWikiLink,
  table: MarkdownTable,
};
