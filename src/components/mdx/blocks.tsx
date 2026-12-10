import {
  Children,
  isValidElement,
  type CSSProperties,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from "react";

export interface RuleCardProps {
  id?: string;
  title?: string;
  tags?: string;
  children?: ReactNode;
}

export function RuleCard({
  id,
  title,
  tags,
  children,
}: RuleCardProps) {
  const tagList = (tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  const hasHeader = Boolean(title) || tagList.length > 0;

  return (
    <aside className="rule-card" id={id}>
      {hasHeader ? (
        <div className="rule-card-header">
          {tagList.length > 0 ? (
            <ul className="rule-card-tags">
              {tagList.map((tag) => (
                <li className="rule-card-tag" key={tag}>
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
          {title ? <p className="rule-card-title">{title}</p> : null}
        </div>
      ) : null}
      <div className="rule-card-content">{children}</div>
    </aside>
  );
}

export interface RuleGridProps {
  columns?: number | string;
  children?: ReactNode;
}

/**
 * 多栏网格容器。
 *
 * columns 从 :::grid 2 传入；在 <768px 时由 CSS 回退为单列。
 */
export function RuleGrid({ columns = 2, children }: RuleGridProps) {
  const parsed =
    typeof columns === "number" ? columns : Number.parseInt(columns, 10);
  const columnCount =
    Number.isFinite(parsed) && parsed >= 1 && parsed <= 6 ? parsed : 2;
  const style = {
    "--rule-grid-columns": String(columnCount),
  } as CSSProperties;

  return (
    <div className="rule-grid" style={style}>
      {children}
    </div>
  );
}

export interface RuleDetailsProps {
  title?: string;
  children?: ReactNode;
}

/**
 * 可折叠详情容器。
 *
 * 使用原生 details/summary，默认折叠，保留键盘与读屏器的原生行为。
 */
export function RuleDetails({
  title = "详情",
  children,
}: RuleDetailsProps) {
  return (
    <details className="rule-details">
      <summary className="rule-details-summary">{title}</summary>
      <div className="rule-details-body">{children}</div>
    </details>
  );
}

type TableProps = ComponentPropsWithoutRef<"table"> & {
  node?: unknown;
};

function countColumns(children: ReactNode): number {
  let count = 0;

  Children.forEach(children, (section) => {
    if (count > 0 || !isValidElement<{ children?: ReactNode }>(section)) {
      return;
    }

    Children.forEach(section.props.children, (row) => {
      if (count > 0 || !isValidElement<{ children?: ReactNode }>(row)) {
        return;
      }

      Children.forEach(row.props.children, (cell) => {
        if (isValidElement(cell) && cell.type === "th") {
          count += 1;
        }
      });
    });
  });

  return count;
}

export function MarkdownTable({
  node,
  children,
  className,
  ...props
}: TableProps) {
  void node;

  const columns = countColumns(children);
  const isWide = columns > 4;

  return (
    <div
      className={`markdown-table-scroll${
        isWide ? " markdown-table-scroll--wide" : ""
      }`}
      role={isWide ? "region" : undefined}
      aria-label={isWide ? "可横向滚动的表格" : undefined}
      tabIndex={isWide ? 0 : undefined}
    >
      <table className={className} {...props}>
        {children}
      </table>
    </div>
  );
}
