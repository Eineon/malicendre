import { Link, useLocation } from "react-router-dom";
import { pages } from "virtual:malicendre-content";
import { resolveCardLink, resolveWikiLink } from "../../lib/wiki-links/resolve";
import {
  normalizeHeadingTarget,
  type HuijiWikiEdition,
} from "../../lib/wiki-links/syntax";

export interface WikiLinkProps {
  target: string;
  kind?: "heading" | "card";
  label?: string;
}

function wikiSyntax(
  kind: "heading" | "card",
  target: string,
  label?: string,
): string {
  const prefix = kind === "card" ? "" : "#";
  const alias = label ? `|${label}` : "";
  return `[[${prefix}${target}${alias}]]`;
}

function BrokenWikiLink({
  syntax,
  reason,
}: {
  syntax: string;
  reason: string;
}) {
  return (
    <span
      className="wiki-link wiki-link--broken"
      title={`${syntax}：${reason}`}
    >
      {syntax}
    </span>
  );
}

/**
 * [[#标题]] 与 [[卡片标题]] 的渲染组件。
 *
 * 链接文字优先使用 | 后的别名，否则显示目标标题；所属页面和完整
 * 上下文放在 title 属性中，并使用 React Router 做站内跳转。
 */
export function WikiLink({ target, kind, label }: WikiLinkProps) {
  const location = useLocation();
  const normalizedTarget = normalizeHeadingTarget(target);
  const customLabel = label?.trim() || undefined;

  if (kind === "card") {
    const resolution = resolveCardLink(
      pages,
      location.pathname,
      normalizedTarget,
    );
    const syntax = wikiSyntax("card", normalizedTarget, customLabel);

    if (!resolution.ok) {
      const reason =
        resolution.reason === "missing"
          ? "找不到同名卡片标题"
          : "存在多个同名卡片标题，无法确定目标";
      return <BrokenWikiLink syntax={syntax} reason={reason} />;
    }

    const { page, card } = resolution.target;

    return (
      <Link
        className="wiki-link"
        to={{ pathname: page.path, hash: card.id }}
        title={`${page.title} / ${card.title}`}
      >
        {customLabel ?? card.title}
      </Link>
    );
  }

  const resolution = resolveWikiLink(
    pages,
    location.pathname,
    normalizedTarget,
  );
  const syntax = wikiSyntax("heading", normalizedTarget, customLabel);

  if (!resolution.ok) {
    const reason =
      resolution.reason === "missing"
        ? "找不到同名标题"
        : "存在多个同名标题，无法确定目标";
    return <BrokenWikiLink syntax={syntax} reason={reason} />;
  }

  const { page, heading } = resolution.target;

  return (
    <Link
      className="wiki-link"
      to={{ pathname: page.path, hash: heading.id }}
      title={`${page.title} / ${heading.text}`}
    >
      {customLabel ?? heading.text}
    </Link>
  );
}

export interface HuijiWikiLinkProps {
  edition?: HuijiWikiEdition;
  target: string;
  label?: string;
}

/**
 * 灰机 Wiki 外链。
 *
 * 关键词作为 wiki 路径段编码；edition 决定 pf1 / pf2 子域；
 * 自定义 label 只影响显示文本。
 */
export function HuijiWikiLink({
  edition = "pf1",
  target,
  label,
}: HuijiWikiLinkProps) {
  const selectedEdition = edition === "pf2" ? "pf2" : "pf1";
  const keyword = target.trim();
  const displayText = label?.trim() || keyword;
  const href = `https://${selectedEdition}.huijiwiki.com/wiki/${encodeURIComponent(keyword)}`;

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
