import { Link, useLocation } from "react-router-dom";
import { pages } from "virtual:malicendre-content";
import type { PageMeta } from "../../lib/routing/types";
import { resolveWikiLink } from "../../lib/wiki-links/resolve";
import { normalizeHeadingTarget } from "../../lib/wiki-links/syntax";

export interface WikiLinkProps {
  target: string;
}

function pagePathOf(page: PageMeta): string {
  return page.path;
}

/**
 * [[#标题]] 的渲染组件。
 *
 * 链接文字只显示目标标题；所属页面和完整上下文放在 title 属性中，
 * 并使用 React Router 做站内跳转。
 */
export function WikiLink({ target }: WikiLinkProps) {
  const location = useLocation();
  const normalizedTarget = normalizeHeadingTarget(target);
  const resolution = resolveWikiLink(
    pages,
    location.pathname,
    normalizedTarget,
  );

  if (!resolution.ok) {
    const reason =
      resolution.reason === "missing"
        ? "找不到同名标题"
        : "存在多个同名标题，无法确定目标";
    return (
      <span
        className="wiki-link wiki-link--broken"
        title={`[[#${normalizedTarget}]]：${reason}`}
      >
        {`[[#${normalizedTarget}]]`}
      </span>
    );
  }

  const { page, heading } = resolution.target;
  const label = heading.text;
  const title = `${page.title} / ${heading.text}`;

  return (
    <Link
      className="wiki-link"
      to={{ pathname: pagePathOf(page), hash: heading.id }}
      title={title}
    >
      {label}
    </Link>
  );
}

const HUIJI_WIKI_BASE = "https://pf1.huijiwiki.com/wiki/";

export interface HuijiWikiLinkProps {
  target: string;
  label?: string;
}

/**
 * 灰机 Wiki 外链。
 *
 * 关键词作为 wiki 路径段编码；自定义 label 只影响显示文本。
 */
export function HuijiWikiLink({ target, label }: HuijiWikiLinkProps) {
  const keyword = target.trim();
  const displayText = label?.trim() || keyword;
  const href = `${HUIJI_WIKI_BASE}${encodeURIComponent(keyword)}`;

  return (
    <a
      className="wiki-external-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`灰机维基：${keyword}`}
    >
      {displayText}
      <svg
        className="wiki-external-link-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M14 4h6v6" />
        <path d="M20 4 10 14" />
        <path d="M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />
      </svg>
    </a>
  );
}
