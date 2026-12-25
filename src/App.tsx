import { useEffect } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";
import { nav, pages } from "virtual:malicendre-content";
import { RootLayout } from "./layouts/RootLayout";
import { DocPage } from "./pages/DocPage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { flattenPages } from "./lib/routing/nav";

function ScrollManager() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = decodeURIComponent(hash.slice(1));
      const scrollToTarget = () => {
        const target = document.getElementById(id);
        if (!target) {
          return;
        }

        // 标题可能在未激活的标签页中；先切换到所有包含它的标签页。
        const panels: HTMLElement[] = [];
        let panel = target.closest<HTMLElement>('[role="tabpanel"]');
        while (panel) {
          panels.unshift(panel);
          panel =
            panel.parentElement?.closest<HTMLElement>('[role="tabpanel"]') ??
            null;
        }

        for (const currentPanel of panels) {
          if (!currentPanel.hidden) {
            continue;
          }

          const tab = Array.from(
            document.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
          ).find(
            (button) =>
              button.getAttribute("aria-controls") === currentPanel.id,
          );
          tab?.click();
        }

        // 标题可能在折叠的 :::details 中；先展开所有祖先 details，
        // 再滚动，否则会停在一个不可见的标题位置。
        let details = target.closest("details");
        while (details) {
          details.open = true;
          details = details.parentElement?.closest("details") ?? null;
        }

        target.scrollIntoView();
      };

      // MDX 页面是懒加载的，首次尝试与延迟重试各一次，
      // 让直接访问带锚点的 URL 也能定位到标题。
      const firstTry = window.setTimeout(scrollToTarget, 80);
      const secondTry = window.setTimeout(scrollToTarget, 320);

      return () => {
        window.clearTimeout(firstTry);
        window.clearTimeout(secondTry);
      };
    }

    window.scrollTo(0, 0);
    return undefined;
  }, [pathname, hash]);

  return null;
}

function AppRoutes() {
  const rootPage = pages.find((page) => page.path === "/");
  const childPages = pages.filter((page) => page.path !== "/");
  const firstPage = rootPage ?? flattenPages(nav)[0];

  return (
    <>
      <ScrollManager />
      <Routes>
        <Route element={<RootLayout />}>
          <Route
            index
            element={
              rootPage ? (
                <DocPage page={rootPage} />
              ) : firstPage ? (
                <Navigate to={firstPage.path} replace />
              ) : (
                <NotFoundPage />
              )
            }
          />
          {childPages.map((page) => (
            <Route
              key={page.id}
              path={page.path}
              element={<DocPage page={page} />}
            />
          ))}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
