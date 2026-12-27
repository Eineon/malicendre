import { Suspense, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  nav,
  pageComponents,
} from "virtual:malicendre-content";
import { mdxComponents } from "../lib/extensions/mdx-components";
import { ClassPageProvider } from "../components/mdx/blocks";
import { SITE_NAME } from "../lib/site";
import { pageTitleAnchorId } from "../lib/class-page";
import { findAdjacentPages } from "../lib/routing/nav";
import type { PageMeta } from "../lib/routing/types";
import {
  MobileTableOfContents,
  TableOfContents,
} from "../components/navigation/TableOfContents";

export function DocPage({ page }: { page: PageMeta }) {
  const Content = pageComponents[page.id];
  const { previous, next } = findAdjacentPages(nav, page.path);
  const isClassPage = page.layout === "class";

  useEffect(() => {
    document.title = `${page.title} · ${SITE_NAME}`;
    return () => {
      document.title = SITE_NAME;
    };
  }, [page.title]);

  if (!Content) {
    return (
      <div className="doc-article">
        <p>页面组件缺失：{page.file}</p>
      </div>
    );
  }

  return (
    <div
      className={`page-grid${
        page.headings.length === 0 ? " page-grid--no-toc" : ""
      }`}
    >
      <article
        key={page.id}
        className={`doc-article${isClassPage ? " doc-article--class" : ""}`}
      >
        <div className="doc-body mx-auto">
          {!isClassPage ? (
            <header className="page-header">
              {page.groupTitle || (import.meta.env.DEV && page.draft) ? (
                <div className="page-eyebrow">
                  {page.groupTitle ? <span>{page.groupTitle}</span> : null}
                  {import.meta.env.DEV && page.draft ? (
                    <span className="draft-badge">草稿</span>
                  ) : null}
                </div>
              ) : null}
              <h1 className="page-title" id={pageTitleAnchorId(page.title)}>
                {page.title}
              </h1>
              {page.description ? (
                <p className="page-summary">{page.description}</p>
              ) : null}
            </header>
          ) : null}

          <MobileTableOfContents headings={page.headings} />

          <div className="prose article-prose">
            <ClassPageProvider
              title={page.title}
              description={page.description}
            >
              <Suspense
                fallback={<p className="loading-text">正在加载页面内容…</p>}
              >
                <Content components={mdxComponents} />
              </Suspense>
            </ClassPageProvider>
          </div>

          <nav className="page-pager" aria-label="上一页与下一页">
            {previous ? (
              <Link className="pager-link" to={previous.path}>
                <span className="pager-label">上一页</span>
                <span className="pager-title">{previous.title}</span>
              </Link>
            ) : (
              <span className="pager-placeholder" aria-hidden="true" />
            )}
            {next ? (
              <Link className="pager-link" to={next.path}>
                <span className="pager-label">下一页</span>
                <span className="pager-title">{next.title}</span>
              </Link>
            ) : (
              <span className="pager-placeholder" aria-hidden="true" />
            )}
          </nav>
        </div>
      </article>

      <TableOfContents headings={page.headings} />
    </div>
  );
}
