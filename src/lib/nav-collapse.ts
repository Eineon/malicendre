import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import type { NavNode } from "./routing/types";
import { findAncestorGroupIds } from "./routing/nav";

/** 旧版持久化键：展开状态不再跨会话保留，读到后直接清掉避免残留死数据。 */
const LEGACY_STORAGE_KEY = "malicendre-nav-collapsed";

interface ExpandedState {
  /** 当前展开集合所对应的路径；路径一变即视为失效。 */
  path: string;
  ids: ReadonlySet<string>;
}

let state: ExpandedState = { path: "", ids: new Set() };
const listeners = new Set<() => void>();

try {
  localStorage.removeItem(LEGACY_STORAGE_KEY);
} catch {
  /* 存储不可用时无需清理。 */
}

function getSnapshot(): ExpandedState {
  return state;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function commit(next: ExpandedState): void {
  state = next;
  for (const listener of listeners) {
    listener();
  }
}

/**
 * 目录分组的展开状态。
 *
 * 状态放在模块级 store 里，桌面侧边栏与移动端抽屉共用同一份。
 * 展开集合只在当前路径下有效：切换页面时整体重置为新路径的祖先链，
 * 因此无关目录与此前手动展开的目录都会被收起。
 */
export function useExpandedGroups(
  nodes: readonly NavNode[],
  pathname: string,
): {
  expandedIds: ReadonlySet<string>;
  toggleGroup: (id: string) => void;
} {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

  const ancestors = useMemo(
    () => findAncestorGroupIds(nodes, pathname) ?? [],
    [nodes, pathname],
  );

  const pathChanged = snapshot.path !== pathname;

  useEffect(() => {
    if (!pathChanged) {
      return;
    }

    commit({ path: pathname, ids: new Set(ancestors) });
  }, [pathChanged, pathname, ancestors]);

  // 路径刚变化时 store 仍是上一页的状态：先按新路径的祖先链渲染，避免“先全展开/保持旧态再被 effect 纠正”的闪烁。
  const expandedIds = useMemo(
    () => (pathChanged ? new Set(ancestors) : snapshot.ids),
    [pathChanged, ancestors, snapshot],
  );

  const toggleGroup = useCallback(
    (id: string) => {
      const ids = new Set(expandedIds);
      if (!ids.delete(id)) {
        ids.add(id);
      }

      commit({ path: pathname, ids });
    },
    [expandedIds, pathname],
  );

  return { expandedIds, toggleGroup };
}
