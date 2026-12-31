import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { pages } from "virtual:malicendre-content";
import { resolveReferenceCandidates } from "../../lib/references/resolve";
import {
  normalizeReferenceTarget,
  type HuijiWikiEdition,
} from "../../lib/references/syntax";
import { highlightText } from "./highlight";
import { ReferenceChooser } from "../ui/ReferenceChooser";

export interface ReferenceLinkProps {
  target: string;
  label?: string;
  raw?: string;
  highlight?: string;
}

function BrokenReferenceLink({
  syntax,
  reason,
  highlight,
}: {
  syntax: string;
  reason: string;
  highlight?: string;
}) {
  return (
    <span
      className="reference-link reference-link--broken"
      title={`${syntax}：${reason}`}
    >
      {highlightText(syntax, highlight)}
    </span>
  );
}

/** 渲染站内交叉引用 `[[#名称]]` 与兜底写法 `[[名称]]`；多个候选时弹出选择器。 */
export function ReferenceLink({
  target,
  label,
  raw,
  highlight,
}: ReferenceLinkProps) {
  const location = useLocation();
  const normalizedTarget = normalizeReferenceTarget(target);
  const customLabel = label?.trim() || undefined;
  const candidates = resolveReferenceCandidates(
    pages,
    location.pathname,
    normalizedTarget,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [chooserOpen, setChooserOpen] = useState(false);

  useEffect(() => {
    setChooserOpen(false);
  }, [location.pathname, location.hash]);

  if (candidates.length === 0) {
    const fallbackSyntax =
      raw || `[[${normalizedTarget}${customLabel ? `|${customLabel}` : ""}]]`;
    return (
      <BrokenReferenceLink
        syntax={fallbackSyntax}
        reason="找不到匹配的标题、页面标题或可引用容器"
        highlight={highlight}
      />
    );
  }

  const first = candidates[0];
  const linkText = highlightText(customLabel ?? first.title, highlight);

  if (candidates.length === 1) {
    return (
      <Link
        className="reference-link"
        to={{ pathname: first.page.path, hash: first.id }}
        title={first.path.join(" › ")}
      >
        {linkText}
      </Link>
    );
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="reference-link reference-link--choice"
        aria-haspopup="dialog"
        title={`有 ${candidates.length} 个匹配位置，点击选择`}
        data-target-count={candidates.length}
        onClick={() => setChooserOpen(true)}
      >
        {linkText}
      </button>
      {chooserOpen ? (
        <ReferenceChooser
          candidates={candidates}
          triggerRef={triggerRef}
          onClose={() => setChooserOpen(false)}
        />
      ) : null}
    </>
  );
}

export interface HuijiWikiLinkProps {
  edition?: HuijiWikiEdition;
  target: string;
  label?: string;
  highlight?: string;
}

/** 渲染 `[[pf1:关键词]]` / `[[pf2:关键词]]` / `[[dnd3:关键词]]` 灰机 Wiki 外链。 */
export function HuijiWikiLink({
  edition = "pf1",
  target,
  label,
  highlight,
}: HuijiWikiLinkProps) {
  const selectedEdition =
    edition === "dnd3" ? "dnd3r" : edition === "pf2" ? "pf2" : "pf1";
  const keyword = target.trim();
  const displayText = label?.trim() || keyword;
  const href = `https://${selectedEdition}.huijiwiki.com/wiki/${encodeURIComponent(keyword)}`;

  return (
    <a
      className="huiji-wiki-link"
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={`灰机维基：${keyword}`}
    >
      {highlightText(displayText, highlight)}
      <svg
        className="huiji-wiki-link-icon"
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
