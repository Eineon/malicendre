import { useId, useRef } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronIcon, CloseIcon } from "../ui/Icons";
import type { NavGroup, NavNode, PageMeta } from "../../lib/routing/types";
import { useExpandedGroups } from "../../lib/nav-collapse";
import { useDialogControl } from "../../lib/use-dialog";

interface SidebarNavProps {
  nodes: readonly NavNode[];
  onNavigate?: () => void;
}

function pageLinkClass({ isActive }: { isActive: boolean }): string {
  return `sidebar-link${isActive ? " is-active" : ""}`;
}

function PageLink({
  page,
  depth,
  onNavigate,
}: {
  page: PageMeta;
  depth: number;
  onNavigate?: () => void;
}) {
  return (
    <NavLink
      to={page.path}
      end
      className={pageLinkClass}
      onClick={onNavigate}
      data-depth={depth}
      title={page.title}
    >
      {page.title}
    </NavLink>
  );
}

function GroupLinks({
  group,
  depth,
  expandedIds,
  onToggle,
  onNavigate,
}: {
  group: NavGroup;
  depth: number;
  expandedIds: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onNavigate?: () => void;
}) {
  const listId = useId();
  const collapsed = !expandedIds.has(group.id);

  return (
    <div
      className="sidebar-group"
      data-depth={depth}
      data-collapsed={collapsed ? "true" : "false"}
    >
      <button
        type="button"
        className="sidebar-group-title"
        aria-expanded={!collapsed}
        aria-controls={listId}
        onClick={() => onToggle(group.id)}
      >
        <ChevronIcon className="sidebar-group-chevron" />
        <span className="sidebar-group-label">{group.title}</span>
      </button>
      <div className="sidebar-group-panel">
        <ul className="sidebar-list" id={listId}>
          {group.children.map((node) =>
            node.type === "page" ? (
              <li key={node.page.id}>
                <PageLink
                  page={node.page}
                  depth={depth + 1}
                  onNavigate={onNavigate}
                />
              </li>
            ) : (
              <li key={node.id}>
                <GroupLinks
                  group={node}
                  depth={depth + 1}
                  expandedIds={expandedIds}
                  onToggle={onToggle}
                  onNavigate={onNavigate}
                />
              </li>
            ),
          )}
        </ul>
      </div>
    </div>
  );
}

export function SidebarNav({ nodes, onNavigate }: SidebarNavProps) {
  const location = useLocation();
  const { expandedIds, toggleGroup } = useExpandedGroups(
    nodes,
    location.pathname,
  );

  return (
    <nav className="sidebar-nav" aria-label="规则目录">
      <p className="sidebar-heading">规则目录</p>
      <ul className="sidebar-list">
        {nodes.map((node) =>
          node.type === "page" ? (
            <li key={node.page.id}>
              <PageLink
                page={node.page}
                depth={0}
                onNavigate={onNavigate}
              />
            </li>
          ) : (
            <li key={node.id}>
              <GroupLinks
                group={node}
                depth={0}
                expandedIds={expandedIds}
                onToggle={toggleGroup}
                onNavigate={onNavigate}
              />
            </li>
          ),
        )}
      </ul>
    </nav>
  );
}

interface MobileNavProps {
  open: boolean;
  nodes: readonly NavNode[];
  onClose: () => void;
}

export function MobileNav({ open, nodes, onClose }: MobileNavProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useDialogControl({
    open,
    onClose,
    panelRef,
    initialFocusRef: closeButtonRef,
  });

  if (!open) {
    return null;
  }

  return (
    <div className="mobile-nav-root">
      <button
        type="button"
        className="mobile-nav-overlay"
        aria-label="关闭规则目录"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        className="mobile-nav-panel"
        role="dialog"
        aria-modal="true"
        aria-label="规则目录"
      >
        <div className="mobile-nav-header">
          <p className="mobile-nav-title">规则目录</p>
          <button
            ref={closeButtonRef}
            type="button"
            className="icon-button"
            aria-label="关闭规则目录"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div className="mobile-nav-scroll">
          <SidebarNav nodes={nodes} onNavigate={onClose} />
        </div>
      </div>
    </div>
  );
}
