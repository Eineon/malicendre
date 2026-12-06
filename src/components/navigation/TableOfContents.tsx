import { useEffect, useRef, useState } from "react";
import type { HeadingItem } from "../../lib/routing/types";

const HEADER_OFFSET = 112;
const NAVIGATION_LOCK_MS = 1200;

interface TocNode {
  heading: HeadingItem;
  children: HeadingItem[];
}

function buildTocNodes(headings: readonly HeadingItem[]): TocNode[] {
  const nodes: TocNode[] = [];
  let currentGroup: TocNode | null = null;

  for (const heading of headings) {
    if (heading.depth === 2) {
      currentGroup = null;
      nodes.push({ heading, children: [] });
    } else if (heading.depth === 3) {
      const node = { heading, children: [] };
      nodes.push(node);
      currentGroup = node;
    } else if (currentGroup) {
      currentGroup.children.push(heading);
    } else {
      nodes.push({ heading, children: [] });
    }
  }

  return nodes;
}

function buildParentH3Map(
  headings: readonly HeadingItem[],
): Map<string, string | null> {
  const parents = new Map<string, string | null>();
  let currentH3: string | null = null;

  for (const heading of headings) {
    if (heading.depth === 3) {
      currentH3 = heading.id;
    } else if (heading.depth === 4) {
      parents.set(heading.id, currentH3);
    }
  }

  return parents;
}

export function TableOfContents({
  headings,
}: {
  headings: readonly HeadingItem[];
}) {
  const [activeId, setActiveId] = useState(headings[0]?.id ?? "");
  const navigationLockRef = useRef(false);
  const navigationTimerRef = useRef<number | null>(null);
  const navigationUnlockRef = useRef<(() => void) | null>(null);

  const tocNodes = buildTocNodes(headings);
  const parentH3ByHeadingId = buildParentH3Map(headings);
  const activeHeading = headings.find((heading) => heading.id === activeId);
  const activeH3Id =
    activeHeading?.depth === 3
      ? activeHeading.id
      : activeHeading?.depth === 4
        ? (parentH3ByHeadingId.get(activeHeading.id) ?? null)
        : null;

  useEffect(() => {
    setActiveId(headings[0]?.id ?? "");
    navigationLockRef.current = false;
    navigationUnlockRef.current?.();
    navigationUnlockRef.current = null;
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current);
      navigationTimerRef.current = null;
    }

    const article = document.querySelector<HTMLElement>(".article-prose");
    if (!article) {
      return;
    }

    let ticking = false;
    let observer: MutationObserver | null = null;

    const update = () => {
      if (navigationLockRef.current) {
        return;
      }

      const elements = Array.from(
        article.querySelectorAll<HTMLElement>("h2[id], h3[id], h4[id]"),
      );

      if (elements.length === 0) {
        return;
      }

      let current = elements[0].id;

      for (const element of elements) {
        if (element.getBoundingClientRect().top <= HEADER_OFFSET) {
          current = element.id;
        }
      }

      const nearBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;

      if (nearBottom) {
        current = elements[elements.length - 1].id;
      }

      setActiveId(current);
    };

    const onScroll = () => {
      if (ticking) {
        return;
      }

      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    };

    // MDX 内容是懒加载的，首帧文章里可能还没有标题；
    // 等内容插入后再算一次当前标题，避免高亮停在第一项。
    observer = new MutationObserver(() => {
      update();
      observer?.disconnect();
      observer = null;
    });
    observer.observe(article, { childList: true, subtree: true });

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    update();

    return () => {
      observer?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [headings]);

  useEffect(
    () => () => {
      if (navigationTimerRef.current !== null) {
        window.clearTimeout(navigationTimerRef.current);
      }
      navigationUnlockRef.current?.();
      navigationUnlockRef.current = null;
    },
    [],
  );

  const handleHeadingClick = (heading: HeadingItem) => {
    navigationUnlockRef.current?.();
    if (navigationTimerRef.current !== null) {
      window.clearTimeout(navigationTimerRef.current);
    }

    navigationLockRef.current = true;
    setActiveId(heading.id);

    const unlock = () => {
      navigationLockRef.current = false;
      window.removeEventListener("scrollend", unlock);
      if (navigationTimerRef.current !== null) {
        window.clearTimeout(navigationTimerRef.current);
        navigationTimerRef.current = null;
      }
      navigationUnlockRef.current = null;
    };

    navigationUnlockRef.current = unlock;
    window.addEventListener("scrollend", unlock, { once: true });
    navigationTimerRef.current = window.setTimeout(
      unlock,
      NAVIGATION_LOCK_MS,
    );
  };

  if (headings.length === 0) {
    return null;
  }

  return (
    <aside className="toc-column" aria-label="本页目录">
      <div className="toc-sticky">
        <p className="toc-title">本页目录</p>
        <ul className="toc-list">
          {tocNodes.map(({ heading, children }) => {
            const isGroup = heading.depth === 3 && children.length > 0;
            const isOpen = isGroup && heading.id === activeH3Id;
            const itemClass =
              heading.depth === 3
                ? "toc-item toc-item--nested"
                : heading.depth === 4
                  ? "toc-item toc-item--deep"
                  : "toc-item";
            const childrenId = `toc-children-${heading.id}`;

            return (
              <li
                key={heading.id}
                className={
                  isGroup ? `${itemClass} toc-item--group` : itemClass
                }
              >
                <a
                  href={`#${heading.id}`}
                  className={`toc-link${activeId === heading.id ? " is-active" : ""}`}
                  aria-current={
                    activeId === heading.id ? "location" : undefined
                  }
                  aria-expanded={isGroup ? isOpen : undefined}
                  aria-controls={isGroup ? childrenId : undefined}
                  onClick={() => handleHeadingClick(heading)}
                >
                  {heading.text}
                </a>
                {isGroup ? (
                  <div
                    id={childrenId}
                    className={
                      isOpen
                        ? "toc-children toc-children--open"
                        : "toc-children"
                    }
                  >
                    <ul className="toc-sublist">
                      {children.map((child) => (
                        <li key={child.id} className="toc-item toc-item--deep">
                          <a
                            href={`#${child.id}`}
                            className={`toc-link${activeId === child.id ? " is-active" : ""}`}
                            aria-current={
                              activeId === child.id ? "location" : undefined
                            }
                            onClick={() => handleHeadingClick(child)}
                          >
                            {child.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </aside>
  );
}

export function MobileTableOfContents({
  headings,
}: {
  headings: readonly HeadingItem[];
}) {
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const mobileHeadings = headings.filter((heading) => heading.depth <= 3);

  if (mobileHeadings.length === 0) {
    return null;
  }

  const close = () => {
    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
  };

  return (
    <details className="mobile-toc" ref={detailsRef}>
      <summary>本页目录</summary>
      <ul className="mobile-toc-list">
        {mobileHeadings.map((heading) => (
          <li key={heading.id} data-depth={heading.depth}>
            <a href={`#${heading.id}`} onClick={close}>
              {heading.text}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
