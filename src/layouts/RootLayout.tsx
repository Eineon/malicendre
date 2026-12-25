import {
  Suspense,
  lazy,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { nav, pages } from "virtual:malicendre-content";
import {
  MobileNav,
  SidebarNav,
} from "../components/navigation/SidebarNav";
import { Emblem, MenuIcon, SearchIcon } from "../components/ui/Icons";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { flattenPages } from "../lib/routing/nav";
import { SITE_NAME, SITE_SUBTITLE } from "../lib/site";

const firstPagePath = flattenPages(nav)[0]?.path ?? "/";
const loadSearchDialog = () => import("../components/ui/SearchDialog");
const LazySearchDialog = lazy(() =>
  loadSearchDialog().then((module) => ({ default: module.SearchDialog })),
);
const preloadSearchDialog = () => {
  void loadSearchDialog().catch(() => undefined);
};

const STAGE_MOTES = [
  { x: "8%", size: "3.5px", dur: "24s", delay: "-4s", drift: "22px", petal: false },
  { x: "18%", size: "8px", dur: "28s", delay: "-11s", drift: "-28px", petal: true },
  { x: "29%", size: "3px", dur: "21s", delay: "-2s", drift: "16px", petal: false },
  { x: "42%", size: "3.5px", dur: "26s", delay: "-16s", drift: "-18px", petal: false },
  { x: "55%", size: "9px", dur: "30s", delay: "-7s", drift: "26px", petal: true },
  { x: "66%", size: "3px", dur: "22s", delay: "-13s", drift: "-20px", petal: false },
  { x: "78%", size: "8px", dur: "27s", delay: "-5s", drift: "-24px", petal: true },
  { x: "88%", size: "3.5px", dur: "23s", delay: "-18s", drift: "18px", petal: false },
  { x: "94%", size: "3px", dur: "25s", delay: "-9s", drift: "-16px", petal: false },
] as const;

export function RootLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    let ticking = false;

    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollable = Math.max(0, doc.scrollHeight - window.innerHeight);
      const progress = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0;
      const progressBar = progressRef.current;

      if (progressBar) {
        progressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (ticking) {
        return;
      }
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        updateProgress();
      });
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [location.pathname]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        preloadSearchDialog();
        setSearchOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const preload = () => preloadSearchDialog();

    if (typeof window.requestIdleCallback === "function") {
      const idleId = window.requestIdleCallback(preload, { timeout: 3000 });
      return () => window.cancelIdleCallback(idleId);
    }

    const timer = window.setTimeout(preload, 1500);
    return () => window.clearTimeout(timer);
  }, []);

  const openSearch = useCallback(() => {
    preloadSearchDialog();
    setMobileNavOpen(false);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <>
      <div className="stage-atmosphere" aria-hidden="true">
        {STAGE_MOTES.map((mote, index) => (
          <span
            key={index}
            className={mote.petal ? "stage-mote stage-mote--petal" : "stage-mote"}
            style={
              {
                "--x": mote.x,
                "--size": mote.size,
                "--dur": mote.dur,
                "--delay": mote.delay,
                "--drift-x": mote.drift,
              } as CSSProperties
            }
          />
        ))}
      </div>

      <a className="skip-link" href="#content">
        跳到正文
      </a>

      <header className="site-header">
        <div className="header-inner">
          <button
            type="button"
            className="icon-button menu-button"
            aria-label="打开规则目录"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
          >
            <MenuIcon />
          </button>

          <Link
            className="brand"
            to={firstPagePath}
            aria-label={`返回《${SITE_NAME}》首页`}
          >
            <Emblem className="brand-emblem" />
            <span className="brand-text">
              <span className="brand-title">{SITE_NAME}</span>
              <span className="brand-sub" aria-hidden="true">
                {SITE_SUBTITLE}
              </span>
            </span>
          </Link>

          <div className="header-actions">
            <button
              type="button"
              className="search-trigger"
              onClick={openSearch}
              onPointerEnter={preloadSearchDialog}
              onFocus={preloadSearchDialog}
              aria-haspopup="dialog"
              aria-label="搜索本书"
            >
              <SearchIcon />
              <span className="search-trigger-label">搜索</span>
              <kbd className="search-shortcut">Ctrl K</kbd>
            </button>
            <ThemeToggle />
          </div>
        </div>
        <div className="reading-progress" aria-hidden="true" ref={progressRef} />
      </header>

      <div className="site-frame">
        <aside className="sidebar-desktop" aria-label="规则目录侧边栏">
          <div className="sidebar-scroll">
            <SidebarNav nodes={nav} />
            <p className="sidebar-note">共 {pages.length} 页</p>
          </div>
        </aside>

        <main id="content" className="main-column" tabIndex={-1}>
          <Outlet />
        </main>
      </div>

      <MobileNav
        open={mobileNavOpen}
        nodes={nav}
        onClose={closeMobileNav}
      />
      {searchOpen ? (
        <Suspense fallback={null}>
          <LazySearchDialog open onClose={closeSearch} />
        </Suspense>
      ) : null}
    </>
  );
}
