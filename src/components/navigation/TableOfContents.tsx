import { useEffect, useRef, useState } from "react";
import type { HeadingItem } from "../../lib/routing/types";

const HEADER_OFFSET = 104;

function findActiveHeading(headings: readonly HeadingItem[]): string {
  const lastHeading = headings[headings.length - 1];
  const maxScroll =
    document.documentElement.scrollHeight - window.innerHeight;
  const atPageBottom = maxScroll > 0 && window.scrollY >= maxScroll - 2;

  // 页面滚到底部时，最后一个标题可能无法到达顶部偏移线；
  // 此时仍应把目录高亮停在最后一项。
  if (atPageBottom && lastHeading) {
    return lastHeading.id;
  }

  let active = headings[0]?.id ?? "";

  for (const heading of headings) {
    const element = document.getElementById(heading.id);
    if (!element) {
      continue;
    }

    if (element.getBoundingClientRect().top <= HEADER_OFFSET) {
      active = heading.id;
    } else {
      break;
    }
  }

  return active;
}

export function TableOfContents({
  headings,
}: {
  headings: readonly HeadingItem[];
}) {
  const [activeId, setActiveId] = useState(headings[0]?.id ?? "");
  const frame = useRef<number | null>(null);

  useEffect(() => {
    if (headings.length === 0) {
      return;
    }

    const update = () => {
      setActiveId(findActiveHeading(headings));
      frame.current = null;
    };

    const onScroll = () => {
      if (frame.current === null) {
        frame.current = window.requestAnimationFrame(update);
      }
    };

    update();
    const initialTimer = window.setTimeout(update, 250);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.clearTimeout(initialTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame.current !== null) {
        window.cancelAnimationFrame(frame.current);
      }
    };
  }, [headings]);

  if (headings.length === 0) {
    return null;
  }

  return (
    <aside className="toc-column" aria-label="本页目录">
      <div className="toc-sticky">
        <p className="toc-title">本页目录</p>
        <ul className="toc-list">
          {headings.map((heading) => (
            <li key={heading.id}>
              <a
                href={`#${heading.id}`}
                className={`toc-link${activeId === heading.id ? " is-active" : ""}`}
                data-depth={heading.depth}
                aria-current={
                  activeId === heading.id ? "location" : undefined
                }
              >
                {heading.text}
              </a>
            </li>
          ))}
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

  if (headings.length === 0) {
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
        {headings.map((heading) => (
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
