import { useRef } from "react";
import { NavLink } from "react-router-dom";
import { CloseIcon } from "../ui/Icons";
import type { NavGroup, NavNode, PageMeta } from "../../lib/routing/types";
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
  onNavigate,
}: {
  group: NavGroup;
  depth: number;
  onNavigate?: () => void;
}) {
  return (
    <div className="sidebar-group" data-depth={depth}>
      <p className="sidebar-group-title">{group.title}</p>
      <ul className="sidebar-list">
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
                onNavigate={onNavigate}
              />
            </li>
          ),
        )}
      </ul>
    </div>
  );
}

export function SidebarNav({ nodes, onNavigate }: SidebarNavProps) {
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
