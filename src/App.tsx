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
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }

    let id: string;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      // 地址栏里的非法百分号编码不应让整页崩溃。
      window.scrollTo(0, 0);
      return undefined;
    }

    if (!id) {
      window.scrollTo(0, 0);
      return undefined;
    }

    let cancelled = false;
    const timers: number[] = [];
    const frames: number[] = [];

    const wait = (milliseconds: number) =>
      new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, milliseconds);
        timers.push(timer);
      });

    const nextFrame = () =>
      new Promise<void>((resolve) => {
        const frame = window.requestAnimationFrame(() => resolve());
        frames.push(frame);
      });

    const isPageLoading = () =>
      document.querySelector(".article-prose .loading-text") !== null;

    const findTarget = async () => {
      // 只有懒加载内容尚未挂载时才继续等待；加载结束后目标仍不存在就直接放弃。
      for (let attempt = 0; attempt < 600; attempt += 1) {
        const target = document.getElementById(id);
        if (target) {
          return target;
        }
        if (!isPageLoading()) {
          return null;
        }
        await wait(50);
        if (cancelled) {
          return null;
        }
      }
      return null;
    };

    const expandTarget = (target: HTMLElement) => {
      const panels: HTMLElement[] = [];
      let panel = target.closest<HTMLElement>('[role="tabpanel"]');
      while (panel) {
        panels.unshift(panel);
        panel =
          panel.parentElement?.closest<HTMLElement>('[role="tabpanel"]') ??
          null;
      }

      const activatedPanels: HTMLElement[] = [];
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
        if (tab) {
          tab.click();
          activatedPanels.push(currentPanel);
        }
      }

      let details = target.closest("details");
      while (details) {
        details.open = true;
        details = details.parentElement?.closest("details") ?? null;
      }

      // 折叠的 feature / power 仍保留在 DOM 中，展开所有祖先后才能正确定位。
      const collapsedHeaders: HTMLButtonElement[] = [];
      const collapseElements: HTMLElement[] = [];
      let feature = target.closest<HTMLElement>(".rule-feature");
      while (feature) {
        const header = Array.from(feature.children).find(
          (child): child is HTMLButtonElement =>
            child instanceof HTMLButtonElement &&
            child.classList.contains("rule-feature-header"),
        );
        if (header && header.getAttribute("aria-expanded") !== "true") {
          const collapse = Array.from(feature.children).find(
            (child): child is HTMLElement =>
              child instanceof HTMLElement &&
              child.classList.contains("rule-feature-collapse"),
          );
          header.click();
          collapsedHeaders.push(header);
          if (collapse) {
            collapseElements.push(collapse);
          }
        }
        feature =
          feature.parentElement?.closest<HTMLElement>(".rule-feature") ??
          null;
      }

      return { activatedPanels, collapsedHeaders, collapseElements };
    };

    const waitForCollapse = async (elements: HTMLElement[]) => {
      if (elements.length === 0) {
        return;
      }
      await nextFrame();
      await nextFrame();
      if (cancelled) {
        return;
      }
      if (
        elements.some(
          (element) => typeof element.getAnimations !== "function",
        )
      ) {
        await wait(320);
        return;
      }

      const animations = elements
        .flatMap((element) => element.getAnimations())
        .filter((animation) => animation.playState === "running");
      if (animations.length === 0) {
        return;
      }

      await Promise.race([
        Promise.allSettled(animations.map((animation) => animation.finished)),
        wait(400),
      ]);
    };

    const scrollToTarget = async () => {
      const target = await findTarget();
      if (!target || cancelled) {
        return;
      }

      const { activatedPanels, collapsedHeaders, collapseElements } =
        expandTarget(target);

      // 点击标签页或特性标题后要等 React 提交状态，隐藏/折叠元素无法滚动到位。
      let framesLeft = 60;
      while (
        !cancelled &&
        framesLeft > 0 &&
        (activatedPanels.some((panel) => panel.hidden) ||
          collapsedHeaders.some(
            (header) => header.getAttribute("aria-expanded") !== "true",
          ))
      ) {
        framesLeft -= 1;
        await nextFrame();
      }
      if (cancelled) {
        return;
      }

      await waitForCollapse(collapseElements);
      if (cancelled) {
        return;
      }

      // 标签页锚点的 id 在内容面板上；滚到标签页容器，标题栏才不会被顶部遮挡。
      const currentTarget = document.getElementById(id) ?? target;
      const scrollTarget = currentTarget.classList.contains("rule-tab-panel")
        ? (currentTarget.closest<HTMLElement>(".rule-tabs") ?? currentTarget)
        : currentTarget;
      scrollTarget.scrollIntoView();
    };

    void scrollToTarget();

    return () => {
      cancelled = true;
      for (const timer of timers) {
        window.clearTimeout(timer);
      }
      for (const frame of frames) {
        window.cancelAnimationFrame(frame);
      }
    };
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
