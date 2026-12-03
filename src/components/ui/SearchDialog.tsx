import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { buildSnippet } from "../../lib/search-index/snippet";
import {
  searchDocuments,
  tokenize,
  type SearchHit,
} from "../../lib/search-index/client";
import { CloseIcon, SearchIcon } from "./Icons";

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

const RESULTS_ID = "malicendre-search-results";
const TITLE_ID = "malicendre-search-title";

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);
  const navigate = useNavigate();
  const deferredQuery = useDeferredValue(query);
  const results = useMemo(
    () => searchDocuments(deferredQuery, 8),
    [deferredQuery],
  );
  const terms = useMemo(() => tokenize(deferredQuery), [deferredQuery]);

  useEffect(() => {
    if (!open) {
      return;
    }

    setQuery("");
    setActiveIndex(0);
    previouslyFocused.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === "Tab") {
        const focusable = panelRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );

        if (!focusable || focusable.length === 0) {
          return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus();
    };
  }, [open, onClose]);

  useEffect(() => {
    setActiveIndex(0);
  }, [deferredQuery]);

  if (!open) {
    return null;
  }

  const goTo = (hit: SearchHit) => {
    onClose();
    navigate(hit.path);
  };

  const onInputKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) =>
        results.length === 0 ? 0 : (index + 1) % results.length,
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) =>
        results.length === 0
          ? 0
          : (index - 1 + results.length) % results.length,
      );
    } else if (event.key === "Enter") {
      const hit = results[activeIndex];
      if (hit) {
        event.preventDefault();
        goTo(hit);
      }
    }
  };

  return createPortal(
    <div
      className="search-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className="search-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={TITLE_ID}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 id={TITLE_ID} className="sr-only">
          搜索本书
        </h2>
        <div className="search-field">
          <SearchIcon className="search-field-icon" />
          <input
            ref={inputRef}
            type="search"
            className="search-input"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="搜索标题、摘要与正文"
            aria-label="搜索本书"
            role="combobox"
            aria-expanded={results.length > 0}
            aria-controls={RESULTS_ID}
            aria-autocomplete="list"
            aria-activedescendant={
              results[activeIndex]
                ? `search-result-${activeIndex}`
                : undefined
            }
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="button"
            className="icon-button search-close"
            aria-label="关闭搜索"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="search-body">
          {deferredQuery.trim() === "" ? (
            <div className="search-hint">
              <p>输入关键词搜索标题、摘要与正文。</p>
              <p>
                中文按词切分，例如输入“先攻”即可命中包含该词的页面。
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="search-empty">
              <p>没有找到与“{deferredQuery.trim()}”匹配的页面。</p>
              <p>可以尝试更短的关键词，或检查对应页面是否被标记为草稿。</p>
            </div>
          ) : (
            <ul
              id={RESULTS_ID}
              className="search-results"
              role="listbox"
              aria-label="搜索结果"
            >
              {results.map((hit, index) => {
                const snippet = buildSnippet(hit.text, terms);
                return (
                  <li
                    key={hit.id}
                    id={`search-result-${index}`}
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`search-result${
                      index === activeIndex ? " is-active" : ""
                    }`}
                    onMouseEnter={() => setActiveIndex(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => goTo(hit)}
                  >
                    <div className="search-result-meta">
                      <span className="search-result-group">{hit.group}</span>
                    </div>
                    <p className="search-result-title">{hit.title}</p>
                    <p className="search-result-snippet">
                      {snippet.before}
                      {snippet.match ? (
                        <mark>{snippet.match}</mark>
                      ) : null}
                      {snippet.after}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="search-footer">
          <span>方向键选择，Enter 打开，Esc 关闭</span>
          <span>{results.length > 0 ? `${results.length} 个结果` : ""}</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
