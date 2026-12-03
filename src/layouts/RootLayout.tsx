import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { nav, pages } from "virtual:malicendre-content";
import {
  MobileNav,
  SidebarNav,
} from "../components/navigation/SidebarNav";
import { SearchDialog } from "../components/ui/SearchDialog";
import { MenuIcon, SearchIcon } from "../components/ui/Icons";
import { Emblem } from "../components/ui/Emblem";
import { ThemeToggle } from "../components/ui/ThemeToggle";
import { flattenPages } from "../lib/routing/nav";
import { SITE_NAME, SITE_SUBTITLE } from "../lib/site";

const firstPagePath = flattenPages(nav)[0]?.path ?? "/";

export function RootLayout() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!mobileNavOpen) {
      return;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [mobileNavOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const openSearch = useCallback(() => {
    setMobileNavOpen(false);
    setSearchOpen(true);
  }, []);

  const closeSearch = useCallback(() => setSearchOpen(false), []);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  return (
    <>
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
            <span className="brand-title">{SITE_NAME}</span>
            <span className="brand-sub" aria-hidden="true">
              {SITE_SUBTITLE}
            </span>
          </Link>

          <div className="header-actions">
            <button
              type="button"
              className="search-trigger"
              onClick={openSearch}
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
      </header>

      <div className="site-frame">
        <aside className="sidebar-desktop" aria-label="规则目录侧边栏">
          <div className="sidebar-scroll">
            <SidebarNav nodes={nav} />
            <p className="sidebar-note">
              共 {pages.length} 页
            </p>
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
      <SearchDialog open={searchOpen} onClose={closeSearch} />
    </>
  );
}
