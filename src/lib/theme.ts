export type Theme = "light" | "dark";

const STORAGE_KEY = "malicendre-theme";
const LEGACY_STORAGE_KEY = "rulebook-theme";

export function getTheme(): Theme {
  if (typeof document === "undefined") {
    return "dark";
  }

  return document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;

  try {
    localStorage.setItem(STORAGE_KEY, theme);
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    /* 隐私模式下 localStorage 可能不可用，主题仍会生效。 */
  }
}

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

/**
 * 切换主题并在支持 View Transitions API 的浏览器里
 * 从触发点展开一圈舞台追光扩散转场。
 */
export function transitionTheme(
  next: Theme,
  origin?: { x: number; y: number },
  onDone?: () => void,
): void {
  const prefersReduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const doc = document as ViewTransitionDocument;

  if (!doc.startViewTransition || prefersReduced) {
    applyTheme(next);
    onDone?.();
    return;
  }

  const x = origin?.x ?? window.innerWidth - 32;
  const y = origin?.y ?? 32;
  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y),
  );

  const transition = doc.startViewTransition(() => {
    applyTheme(next);
    onDone?.();
  });

  transition.ready
    .then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`,
          ],
        },
        {
          duration: 540,
          easing: "cubic-bezier(0.22, 1, 0.36, 1)",
          pseudoElement: "::view-transition-new(root)",
        },
      );
    })
    .catch(() => {
      /* 过渡被快速中断时忽略 */
    });
}

export function hasStoredTheme(): boolean {
  try {
    return (
      localStorage.getItem(STORAGE_KEY) !== null ||
      localStorage.getItem(LEGACY_STORAGE_KEY) !== null
    );
  } catch {
    return false;
  }
}
