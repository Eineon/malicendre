import {
  Children,
  Fragment,
  cloneElement,
  createContext,
  isValidElement,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ComponentPropsWithoutRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { highlightText } from "./highlight";
import { HuijiWikiLink, ReferenceLink } from "./links";
import { pageTitleAnchorId } from "../../lib/class-page";
import { formatFeatureLevel, isTruthyFlag } from "../../lib/features";
import {
  formatUnitText,
  getUnitDefinition,
  resolveUnitColor,
  unitValueText,
} from "../../lib/units";

const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

interface ClassPageContextValue {
  title: string;
  description: string;
}

const ClassPageContext = createContext<ClassPageContextValue | null>(null);

export function ClassPageProvider({
  title,
  description,
  children,
}: ClassPageContextValue & { children?: ReactNode }) {
  return (
    <ClassPageContext.Provider value={{ title, description }}>
      {children}
    </ClassPageContext.Provider>
  );
}

type RuleTagKind = "sp" | "su" | "ex";

function ruleTagKind(tag: string): RuleTagKind | null {
  const normalized = tag.trim().toUpperCase();
  if (normalized === "SP" || normalized === "SU" || normalized === "EX") {
    return normalized.toLowerCase() as RuleTagKind;
  }
  return null;
}

function partitionRuleTags(tags: string | undefined): {
  typeTags: string[];
  otherTags: string[];
} {
  const tagList = (tags ?? "")
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  return {
    typeTags: tagList.filter((tag) => ruleTagKind(tag) !== null),
    otherTags: tagList.filter((tag) => ruleTagKind(tag) === null),
  };
}

function RuleTagSeal({ tag }: { tag: string }) {
  const kind = ruleTagKind(tag);
  if (!kind) {
    return null;
  }

  return (
    <span className={`rule-tag-seal rule-tag-seal--${kind}`}>
      {tag.trim().toUpperCase()}
    </span>
  );
}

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
  const { typeTags, otherTags } = partitionRuleTags(tags);
  const hasTitleGroup = Boolean(title) || typeTags.length > 0;
  const hasHeader = hasTitleGroup || otherTags.length > 0;

  return (
    <aside className="rule-card" id={id}>
      {hasHeader ? (
        <div className="rule-card-header">
          {hasTitleGroup ? (
            <div className="rule-card-title-group">
              {title ? <p className="rule-card-title">{title}</p> : null}
              {typeTags.map((tag) => (
                <RuleTagSeal key={tag} tag={tag} />
              ))}
            </div>
          ) : null}
          {otherTags.length > 0 ? (
            <ul className="rule-card-tags">
              {otherTags.map((tag) => (
                <li className="rule-card-tag" key={tag}>
                  {tag}
                </li>
              ))}
            </ul>
          ) : null}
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
  id?: string;
  title?: string;
  children?: ReactNode;
}

export function RuleDetails({
  id,
  title = "详情",
  children,
}: RuleDetailsProps) {
  return (
    <details className="rule-details" id={id}>
      <summary className="rule-details-summary">{title}</summary>
      <div className="rule-details-body">{children}</div>
    </details>
  );
}

export interface RuleTabProps {
  id?: string;
  title?: string;
  children?: ReactNode;
}

export function RuleTab({ children }: RuleTabProps) {
  return <div className="rule-tab-panel">{children}</div>;
}

interface TabItem {
  key: string | number;
  title: string;
  anchorId?: string;
  content: ReactNode;
}

function collectTabs(children: ReactNode): TabItem[] {
  const items: TabItem[] = [];

  const visit = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (
        !isValidElement<{
          id?: string;
          title?: string;
          children?: ReactNode;
        }>(child)
      ) {
        return;
      }

      if (child.type === RuleTab) {
        items.push({
          key: child.key ?? items.length,
          title: child.props.title?.trim() || `标签 ${items.length + 1}`,
          anchorId: child.props.id?.trim() || undefined,
          content: child.props.children,
        });
        return;
      }

      if (child.type === Fragment) {
        visit(child.props.children);
      }
    });
  };

  visit(children);
  return items;
}

export interface RuleTabsProps {
  children?: ReactNode;
}

/** 非激活面板保留在 DOM 中（hidden），保证搜索与目录完整性；高度通过 ResizeObserver 平滑过渡。 */
export function RuleTabs({ children }: RuleTabsProps) {
  const tabs = collectTabs(children);
  const baseId =
    useId().replace(/[^a-zA-Z0-9_-]/g, "") || "rule-tabs";
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState<"left" | "right">("right");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const panelRefs = useRef<Array<HTMLDivElement | null>>([]);
  const trackRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLSpanElement>(null);
  const panelsRef = useRef<HTMLDivElement>(null);

  const activeTabIndex =
    tabs.length > 0 ? Math.min(activeIndex, tabs.length - 1) : 0;

  const activateTab = (nextIndex: number) => {
    if (
      nextIndex === activeTabIndex ||
      nextIndex < 0 ||
      nextIndex >= tabs.length
    ) {
      return;
    }

    setDirection(nextIndex > activeTabIndex ? "right" : "left");
    setActiveIndex(nextIndex);
  };

  const handleTabKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (tabs.length === 0) {
      return;
    }

    let nextIndex: number | null = null;

    if (event.key === "ArrowRight") {
      nextIndex = (index + 1) % tabs.length;
    } else if (event.key === "ArrowLeft") {
      nextIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex === null) {
      return;
    }

    event.preventDefault();
    activateTab(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  // 测量结果通过 ref 直接写入样式，避免 setState 引起额外的渲染与布局。
  useIsomorphicLayoutEffect(() => {
    if (tabs.length === 0) {
      if (indicatorRef.current) {
        indicatorRef.current.dataset.ready = "false";
        indicatorRef.current.style.width = "0px";
      }
      return;
    }

    const track = trackRef.current;
    const activeButton = tabRefs.current[activeTabIndex];
    if (!track || !activeButton) {
      return;
    }

    const updateIndicator = () => {
      const indicator = indicatorRef.current;
      if (!indicator) {
        return;
      }

      const left = activeButton.offsetLeft;
      const width = activeButton.offsetWidth;
      const transform = `translateX(${left}px)`;
      const nextWidth = `${width}px`;

      if (indicator.style.transform !== transform) {
        indicator.style.transform = transform;
      }
      if (indicator.style.width !== nextWidth) {
        indicator.style.width = nextWidth;
      }
      indicator.dataset.ready = "true";
    };

    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(updateIndicator);
    let fallbackFrame: number | null = null;
    if (observer) {
      observer.observe(track);
      observer.observe(activeButton);
    } else {
      // 无 ResizeObserver 的旧浏览器：等首帧绘制后再量测。
      fallbackFrame = window.requestAnimationFrame(updateIndicator);
    }
    window.addEventListener("resize", updateIndicator);

    return () => {
      observer?.disconnect();
      if (fallbackFrame !== null) {
        window.cancelAnimationFrame(fallbackFrame);
      }
      window.removeEventListener("resize", updateIndicator);
    };
  }, [activeTabIndex, tabs.length]);

  useIsomorphicLayoutEffect(() => {
    const activePanel =
      tabs.length > 0 ? panelRefs.current[activeTabIndex] : null;
    const panels = panelsRef.current;

    if (!activePanel || !panels) {
      if (panels) {
        panels.style.height = "";
      }
      return;
    }

    const updateHeight = () => {
      panels.style.height = `${activePanel.offsetHeight}px`;
    };

    if (typeof ResizeObserver === "undefined") {
      const fallbackFrame = window.requestAnimationFrame(updateHeight);
      return () => window.cancelAnimationFrame(fallbackFrame);
    }

    const observer = new ResizeObserver(updateHeight);
    observer.observe(activePanel);
    return () => observer.disconnect();
  }, [activeTabIndex, tabs.length]);

  if (tabs.length === 0) {
    return <div className="rule-tabs">{children}</div>;
  }

  return (
    <div className="rule-tabs">
      <div className="rule-tabs-bar overflow-x-auto">
        <div
          className="rule-tabs-track"
          role="tablist"
          aria-label="内容标签页"
          aria-orientation="horizontal"
          ref={trackRef}
        >
          {tabs.map((tab, index) => {
            const isActive = index === activeTabIndex;
            const tabId = `${baseId}-tab-${index}`;
            const panelId =
              tab.anchorId ?? `${baseId}-panel-${index}`;

            return (
              <button
                key={tab.key}
                ref={(element) => {
                  tabRefs.current[index] = element;
                }}
                type="button"
                role="tab"
                id={tabId}
                className={`rule-tab-button${isActive ? " is-active" : ""}`}
                aria-selected={isActive}
                aria-controls={panelId}
                tabIndex={isActive ? 0 : -1}
                onClick={() => activateTab(index)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
              >
                {tab.title}
              </button>
            );
          })}
          <span
            className="rule-tabs-indicator"
            aria-hidden="true"
            data-ready="false"
            ref={indicatorRef}
          />
        </div>
      </div>
      <div className="rule-tabs-panels" ref={panelsRef}>
        {tabs.map((tab, index) => {
          const isActive = index === activeTabIndex;
          const tabId = `${baseId}-tab-${index}`;
          const panelId =
            tab.anchorId ?? `${baseId}-panel-${index}`;

          return (
            <div
              key={tab.key}
              ref={(element) => {
                panelRefs.current[index] = element;
              }}
              className={`rule-tab-panel${isActive ? " is-active" : ""}`}
              role="tabpanel"
              id={panelId}
              aria-labelledby={tabId}
              data-direction={isActive ? direction : undefined}
              hidden={!isActive}
            >
              {tab.content}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RuleClassLead({ children }: { children?: ReactNode }) {
  const page = useContext(ClassPageContext);

  if (!page) {
    return <>{children}</>;
  }

  const titleId = pageTitleAnchorId(page.title);

  return (
    <header className="class-hero" aria-labelledby={titleId}>
      <div className="class-hero-heading">
        <h1 className="class-hero-title" id={titleId}>
          {page.title}
        </h1>
        {page.description ? (
          <p className="class-hero-description">{page.description}</p>
        ) : null}
      </div>
      {children ? <div className="class-hero-body">{children}</div> : null}
    </header>
  );
}

export interface RuleCompatProps {
  children?: ReactNode;
}

export function RuleCompat({ children }: RuleCompatProps) {
  return (
    <aside className="rule-compat" role="note">
      {children}
    </aside>
  );
}

export interface RuleFeatureProps {
  id?: string;
  title?: string;
  tags?: string;
  lv?: string;
  note?: string;
  replaces?: string;
  archetype?: string;
  collapsed?: boolean | string;
  children?: ReactNode;
}

export interface RuleFeaturesProps {
  collapsed?: boolean | string;
  children?: ReactNode;
}

export type RulePowerProps = RuleFeatureProps;
export type RulePowerGroupProps = RuleFeatureProps;

type PowerGroupPart =
  | { kind: "power"; key: string; index: number; props: RulePowerProps }
  | { kind: "node"; key: string; node: ReactNode };

interface CollectedPowerGroup {
  key: string | number;
  props: RulePowerGroupProps;
  parts: PowerGroupPart[];
  powers: RulePowerProps[];
}

type CollectedFeatureEntry =
  | {
      kind: "feature";
      key: string | number;
      props: RuleFeatureProps;
    }
  | ({ kind: "group" } & CollectedPowerGroup);

function collectPowerGroupParts(children: ReactNode): {
  parts: PowerGroupPart[];
  powers: RulePowerProps[];
} {
  const parts: PowerGroupPart[] = [];
  const powers: RulePowerProps[] = [];
  let nextNodeKey = 0;

  const visit = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (typeof child === "string") {
        if (child.trim()) {
          parts.push({
            kind: "node",
            key: `node-${nextNodeKey}`,
            node: child,
          });
          nextNodeKey += 1;
        }
        return;
      }

      if (typeof child === "number") {
        parts.push({ kind: "node", key: `node-${nextNodeKey}`, node: child });
        nextNodeKey += 1;
        return;
      }

      if (!isValidElement<RulePowerProps>(child)) {
        return;
      }

      if (child.type === RulePower) {
        const index = powers.length;
        powers.push(child.props);
        parts.push({
          kind: "power",
          key: `power-${index}`,
          index,
          props: child.props,
        });
        return;
      }

      if (child.type === Fragment) {
        visit(child.props.children);
        return;
      }

      parts.push({
        kind: "node",
        key: `node-${nextNodeKey}`,
        node: child,
      });
      nextNodeKey += 1;
    });
  };

  visit(children);
  return { parts, powers };
}

function collectFeatureEntries(children: ReactNode): {
  entries: CollectedFeatureEntry[];
  extras: ReactNode[];
} {
  const entries: CollectedFeatureEntry[] = [];
  const extras: ReactNode[] = [];

  const visit = (nodes: ReactNode) => {
    Children.forEach(nodes, (child) => {
      if (typeof child === "string") {
        if (child.trim()) {
          extras.push(child);
        }
        return;
      }

      if (typeof child === "number") {
        extras.push(child);
        return;
      }

      if (!isValidElement<RulePowerGroupProps>(child)) {
        return;
      }

      if (child.type === RuleFeature) {
        entries.push({
          kind: "feature",
          key: child.key ?? entries.length,
          props: child.props,
        });
        return;
      }

      if (child.type === RulePowerGroup) {
        const { parts, powers } = collectPowerGroupParts(
          child.props.children,
        );
        entries.push({
          kind: "group",
          key: child.key ?? entries.length,
          props: child.props,
          parts,
          powers,
        });
        return;
      }

      if (child.type === Fragment) {
        visit(child.props.children);
        return;
      }

      extras.push(child);
    });
  };

  visit(children);
  return { entries, extras };
}

function featureNoteClass(note: string | undefined): string {
  switch (note?.trim()) {
    case "调整":
      return "rule-feature-note--adjust";
    case "新增":
      return "rule-feature-note--new";
    case "替换":
      return "rule-feature-note--replace";
    case "移除":
      return "rule-feature-note--remove";
    default:
      return "rule-feature-note--neutral";
  }
}

function FeatureChevron() {
  return (
    <svg
      className="rule-feature-chevron"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

interface FeatureItemViewProps extends RuleFeatureProps {
  featureId: string;
  expanded: boolean;
  onToggle: () => void;
  hidden?: boolean;
  nested?: boolean;
}

function FeatureItemView({
  featureId,
  title,
  tags,
  lv,
  note,
  replaces,
  archetype,
  children,
  expanded,
  onToggle,
  hidden = false,
  nested = false,
}: FeatureItemViewProps) {
  const displayTitle = title?.trim() || "未命名特性";
  const { typeTags, otherTags } = partitionRuleTags(tags);
  const levelLabel = formatFeatureLevel(lv);
  const noteLabel = note?.trim();
  const replacesLabel = replaces?.trim();
  const archetypeLabel = archetype?.trim();
  const titleId = `${featureId}-title`;
  const panelId = `${featureId}-content`;

  return (
    <article
      id={featureId}
      className={`rule-feature${
        archetypeLabel ? " rule-feature--variant" : ""
      }${nested ? " rule-feature--grouped" : ""}${
        expanded ? " is-expanded" : ""
      }`}
      hidden={hidden}
    >
      <button
        type="button"
        id={titleId}
        className="rule-feature-header"
        aria-expanded={expanded}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span className="rule-feature-heading">
          {levelLabel ? (
            <span className="rule-feature-level">{levelLabel}</span>
          ) : null}
          <span className="rule-feature-title-group">
            <span className="rule-feature-name">{displayTitle}</span>
            {typeTags.map((tag) => (
              <RuleTagSeal key={tag} tag={tag} />
            ))}
          </span>
        </span>
        <span className="rule-feature-meta">
          {otherTags.map((tag) => (
            <span className="rule-feature-tag" key={tag}>
              {tag}
            </span>
          ))}
          {archetypeLabel ? (
            <span className="rule-feature-archetype">
              {archetypeLabel}
            </span>
          ) : null}
          {noteLabel ? (
            <span
              className={`rule-feature-note ${featureNoteClass(noteLabel)}`}
            >
              {noteLabel}
            </span>
          ) : null}
          <FeatureChevron />
        </span>
      </button>
      {replacesLabel ? (
        <p className="rule-feature-replaces">
          <span aria-hidden="true">↳</span> 可被视作：{replacesLabel}
        </p>
      ) : null}
      <div
        id={panelId}
        className="rule-feature-collapse"
        role="region"
        aria-labelledby={titleId}
        aria-hidden={!expanded}
        inert={!expanded}
      >
        <div className="rule-feature-collapse-inner">
          <div className="rule-feature-body">{children}</div>
        </div>
      </div>
    </article>
  );
}

export function RuleFeature({
  id,
  title,
  tags,
  lv,
  note,
  replaces,
  archetype,
  collapsed,
  children,
}: RuleFeatureProps) {
  const generatedId =
    useId().replace(/[^a-zA-Z0-9_-]/g, "") || "feature";
  const featureId = id?.trim() || `${generatedId}-feature`;
  const [expanded, setExpanded] = useState(
    () => !isTruthyFlag(collapsed),
  );

  return (
    <FeatureItemView
      featureId={featureId}
      title={title}
      tags={tags}
      lv={lv}
      note={note}
      replaces={replaces}
      archetype={archetype}
      expanded={expanded}
      onToggle={() => setExpanded((value) => !value)}
    >
      {children}
    </FeatureItemView>
  );
}

export function RulePower({
  id,
  title,
  tags,
  lv,
  note,
  replaces,
  archetype,
  collapsed,
  children,
}: RulePowerProps) {
  const generatedId =
    useId().replace(/[^a-zA-Z0-9_-]/g, "") || "power";
  const powerId = id?.trim() || `${generatedId}-power`;
  const [expanded, setExpanded] = useState(
    () => !isTruthyFlag(collapsed),
  );

  return (
    <FeatureItemView
      featureId={powerId}
      title={title}
      tags={tags}
      lv={lv}
      note={note}
      replaces={replaces}
      archetype={archetype}
      expanded={expanded}
      onToggle={() => setExpanded((value) => !value)}
      nested
    >
      {children}
    </FeatureItemView>
  );
}

interface PowerGroupShellProps {
  groupId: string;
  title?: string;
  tags?: string;
  lv?: string;
  note?: string;
  archetype?: string;
  hidden?: boolean;
  children?: ReactNode;
}

function PowerGroupShell({
  groupId,
  title,
  tags,
  lv,
  note,
  archetype,
  hidden = false,
  children,
}: PowerGroupShellProps) {
  const displayTitle = title?.trim() || "未命名能力组";
  const { typeTags, otherTags } = partitionRuleTags(tags);
  const levelLabel = formatFeatureLevel(lv);
  const noteLabel = note?.trim();
  const archetypeLabel = archetype?.trim();
  const titleId = `${groupId}-title`;

  return (
    <section
      id={groupId}
      className="rule-power-group"
      hidden={hidden}
      aria-labelledby={titleId}
    >
      <header className="rule-power-group-header">
        <div className="rule-power-group-heading">
          {levelLabel ? (
            <span className="rule-feature-level">{levelLabel}</span>
          ) : null}
          <span className="rule-power-group-title-group">
            <span className="rule-power-group-title" id={titleId}>
              {displayTitle}
            </span>
            {typeTags.map((tag) => (
              <RuleTagSeal key={tag} tag={tag} />
            ))}
          </span>
        </div>
        {otherTags.length > 0 || archetypeLabel || noteLabel ? (
          <div className="rule-power-group-meta">
            {otherTags.map((tag) => (
              <span className="rule-feature-tag" key={tag}>
                {tag}
              </span>
            ))}
            {archetypeLabel ? (
              <span className="rule-feature-archetype">{archetypeLabel}</span>
            ) : null}
            {noteLabel ? (
              <span
                className={`rule-feature-note ${featureNoteClass(noteLabel)}`}
              >
                {noteLabel}
              </span>
            ) : null}
          </div>
        ) : null}
      </header>
      <div className="rule-power-group-content">{children}</div>
    </section>
  );
}

interface PowerGroupViewProps {
  groupId: string;
  group: Omit<CollectedPowerGroup, "key">;
  hidden?: boolean;
  isPowerExpanded: (index: number) => boolean;
  onTogglePower: (index: number) => void;
}

function PowerGroupView({
  groupId,
  group,
  hidden = false,
  isPowerExpanded,
  onTogglePower,
}: PowerGroupViewProps) {
  const { props, parts } = group;

  return (
    <PowerGroupShell
      groupId={groupId}
      title={props.title}
      tags={props.tags}
      lv={props.lv}
      note={props.note}
      archetype={props.archetype}
      hidden={hidden}
    >
      {parts.map((part) => {
        if (part.kind === "node") {
          return <Fragment key={part.key}>{part.node}</Fragment>;
        }

        const powerProps = part.props;
        const powerId =
          powerProps.id?.trim() || `${groupId}-power-${part.index}`;

        return (
          <FeatureItemView
            key={part.key}
            featureId={powerId}
            title={powerProps.title}
            tags={powerProps.tags}
            lv={powerProps.lv}
            note={powerProps.note}
            replaces={powerProps.replaces}
            archetype={powerProps.archetype}
            expanded={isPowerExpanded(part.index)}
            onToggle={() => onTogglePower(part.index)}
            nested
          >
            {powerProps.children}
          </FeatureItemView>
        );
      })}
    </PowerGroupShell>
  );
}

export function RulePowerGroup({
  id,
  title,
  tags,
  lv,
  note,
  archetype,
  children,
}: RulePowerGroupProps) {
  const generatedId =
    useId().replace(/[^a-zA-Z0-9_-]/g, "") || "power-group";
  const groupId = id?.trim() || `${generatedId}-power-group`;
  const { parts, powers } = collectPowerGroupParts(children);
  const [expanded, setExpanded] = useState<Set<number>>(
    () =>
      new Set(
        powers
          .map((power, index) => ({ power, index }))
          .filter(({ power }) => !isTruthyFlag(power.collapsed))
          .map(({ index }) => index),
      ),
  );

  const group = {
    props: { title, tags, lv, note, archetype, children },
    parts,
    powers,
  };

  return (
    <PowerGroupView
      groupId={groupId}
      group={group}
      isPowerExpanded={(index) => expanded.has(index)}
      onTogglePower={(index) =>
        setExpanded((previous) => {
          const next = new Set(previous);
          if (next.has(index)) {
            next.delete(index);
          } else {
            next.add(index);
          }
          return next;
        })
      }
    />
  );
}

export function RuleFeatures({
  collapsed,
  children,
}: RuleFeaturesProps) {
  const { entries, extras } = collectFeatureEntries(children);
  const baseId =
    useId().replace(/[^a-zA-Z0-9_-]/g, "") || "features";
  const [expanded, setExpanded] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    const containerCollapsed = isTruthyFlag(collapsed);

    if (containerCollapsed) {
      return initial;
    }

    entries.forEach((entry, entryIndex) => {
      if (entry.kind === "feature") {
        if (!isTruthyFlag(entry.props.collapsed)) {
          initial.add(`feature:${entryIndex}`);
        }
        return;
      }

      entry.powers.forEach((power, powerIndex) => {
        if (!isTruthyFlag(power.collapsed)) {
          initial.add(`power:${entryIndex}:${powerIndex}`);
        }
      });
    });

    return initial;
  });
  const [filter, setFilter] = useState("__all__");

  interface FeatureFilterOption {
    value: string;
    label: string;
    count: number;
  }

  const archetypeCounts = new Map<string, number>();
  const groupOptions: FeatureFilterOption[] = [];
  let allCount = 0;
  let baseCount = 0;

  entries.forEach((entry, entryIndex) => {
    if (entry.kind === "group") {
      const powerCount = entry.powers.length;
      const archetype = entry.props.archetype?.trim() ?? "";
      allCount += powerCount;

      if (archetype) {
        archetypeCounts.set(
          archetype,
          (archetypeCounts.get(archetype) ?? 0) + powerCount,
        );
      } else {
        baseCount += powerCount;
        groupOptions.push({
          value: `group:${entryIndex}`,
          label: entry.props.title?.trim() || "未命名能力组",
          count: powerCount,
        });
      }
      return;
    }

    allCount += 1;
    const archetype = entry.props.archetype?.trim() ?? "";

    if (archetype) {
      archetypeCounts.set(
        archetype,
        (archetypeCounts.get(archetype) ?? 0) + 1,
      );
    } else {
      baseCount += 1;
    }
  });

  const variantOptions: FeatureFilterOption[] = [
    ...archetypeCounts.entries(),
  ].map(([label, count]) => ({
    value: `archetype:${label}`,
    label,
    count,
  }));
  const hasFilters = variantOptions.length > 0 || groupOptions.length > 0;

  const filterOptions: FeatureFilterOption[] = hasFilters
    ? [
        { value: "__all__", label: "全部", count: allCount },
        { value: "__base__", label: "基础", count: baseCount },
        ...groupOptions,
        ...variantOptions,
      ]
    : [];

  const matchesFilter = (
    entry: CollectedFeatureEntry,
    entryIndex: number,
  ): boolean => {
    if (filter === "__all__") {
      return true;
    }

    const archetype = entry.props.archetype?.trim() ?? "";
    if (filter === "__base__") {
      return archetype === "";
    }

    if (filter.startsWith("group:")) {
      return entry.kind === "group" && `group:${entryIndex}` === filter;
    }

    return `archetype:${archetype}` === filter;
  };

  const visibleEntryIndices = entries
    .map((_, index) => index)
    .filter((index) => matchesFilter(entries[index], index));
  const visibleEntrySet = new Set(visibleEntryIndices);
  const visibleExpansionKeys: string[] = [];

  for (const entryIndex of visibleEntryIndices) {
    const entry = entries[entryIndex];
    if (entry.kind === "feature") {
      visibleExpansionKeys.push(`feature:${entryIndex}`);
      continue;
    }

    entry.powers.forEach((_, powerIndex) => {
      visibleExpansionKeys.push(`power:${entryIndex}:${powerIndex}`);
    });
  }

  const allVisibleExpanded =
    visibleExpansionKeys.length > 0 &&
    visibleExpansionKeys.every((key) => expanded.has(key));

  const toggleExpandedKey = (key: string) => {
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const toggleAllVisible = () => {
    if (visibleExpansionKeys.length === 0) {
      return;
    }

    setExpanded((previous) => {
      const next = new Set(previous);

      for (const key of visibleExpansionKeys) {
        if (allVisibleExpanded) {
          next.delete(key);
        } else {
          next.add(key);
        }
      }

      return next;
    });
  };

  if (entries.length === 0) {
    return <section className="rule-features">{children}</section>;
  }

  return (
    <section className="rule-features">
      <div className="rule-features-toolbar">
        {hasFilters ? (
          <div
            className="rule-features-filters"
            role="group"
            aria-label="按职业特性、能力组与变体筛选"
          >
            {filterOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                className={`rule-features-filter${
                  filter === option.value ? " is-active" : ""
                }`}
                aria-pressed={filter === option.value}
                onClick={() => setFilter(option.value)}
              >
                <span>{option.label}</span>
                <span className="rule-features-filter-count">
                  {option.count}
                </span>
              </button>
            ))}
          </div>
        ) : null}

        <div className="rule-features-actions">
          <button
            type="button"
            className="rule-features-toggle-all"
            onClick={toggleAllVisible}
            disabled={visibleExpansionKeys.length === 0}
          >
            {allVisibleExpanded ? "全部收起" : "全部展开"}
          </button>
        </div>
      </div>

      <div className="rule-features-grid">
        {entries.map((entry, entryIndex) => {
          if (entry.kind === "group") {
            const groupId =
              entry.props.id?.trim() || `${baseId}-group-${entryIndex}`;

            return (
              <PowerGroupView
                key={entry.key}
                groupId={groupId}
                group={entry}
                hidden={!visibleEntrySet.has(entryIndex)}
                isPowerExpanded={(powerIndex) =>
                  expanded.has(`power:${entryIndex}:${powerIndex}`)
                }
                onTogglePower={(powerIndex) =>
                  toggleExpandedKey(`power:${entryIndex}:${powerIndex}`)
                }
              />
            );
          }

          const featureId =
            entry.props.id?.trim() || `${baseId}-feature-${entryIndex}`;
          const expansionKey = `feature:${entryIndex}`;

          return (
            <FeatureItemView
              key={entry.key}
              featureId={featureId}
              title={entry.props.title}
              lv={entry.props.lv}
              note={entry.props.note}
              replaces={entry.props.replaces}
              archetype={entry.props.archetype}
              expanded={expanded.has(expansionKey)}
              onToggle={() => toggleExpandedKey(expansionKey)}
              hidden={!visibleEntrySet.has(entryIndex)}
            >
              {entry.props.children}
            </FeatureItemView>
          );
        })}
      </div>

      {visibleEntryIndices.length === 0 ? (
        <p className="rule-features-empty" role="status">
          没有符合当前筛选的特性。
        </p>
      ) : null}

      {extras.length > 0 ? (
        <div className="rule-features-extra">{extras}</div>
      ) : null}
    </section>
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

export interface UnitBadgeProps {
  unit: string;
  value?: string | number;
  color?: string;
  highlight?: string;
}

export function UnitBadge({ unit, value, color, highlight }: UnitBadgeProps) {
  const definition = getUnitDefinition(unit);
  const unitLabel = definition?.label ?? unit.trim().toUpperCase();
  const variant = definition?.variant;
  const rawValue = unitValueText(value);
  const normalizedColor = resolveUnitColor(color);
  const fullLabel = formatUnitText(rawValue, unit);
  const needle = highlight?.trim().toLowerCase() ?? "";
  const valueMatch =
    needle.length > 0 && rawValue.toLowerCase().includes(needle);
  const unitMatch =
    needle.length > 0 && unitLabel.toLowerCase().includes(needle);
  const crossBoundary =
    needle.length > 0 &&
    !valueMatch &&
    !unitMatch &&
    fullLabel.toLowerCase().includes(needle);
  const valueNode = (
    <span className="unit-badge-value">
      {highlightText(rawValue, highlight)}
    </span>
  );
  const unitNode = (
    <span className="unit-badge-unit">
      {highlightText(unitLabel, highlight)}
    </span>
  );
  const content =
    variant === "prefix" ? (
      <>
        {unitNode}
        {valueNode}
      </>
    ) : (
      <>
        {valueNode}
        {unitNode}
      </>
    );

  return (
    <span
      className={`unit-badge${variant ? ` unit-badge--${variant}` : ""}${
        normalizedColor
          ? ` unit-badge--colored unit-badge--${normalizedColor}`
          : ""
      }`}
    >
      {crossBoundary ? (
        <mark className="data-table-mark">{content}</mark>
      ) : (
        content
      )}
    </span>
  );
}

function CalloutGlyph({ variant }: { variant: "info" | "warn" }) {
  const common = {
    width: 18,
    height: 18,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.9,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
  };

  if (variant === "warn") {
    return (
      <svg {...common}>
        <path d="M10.3 3.7 2.4 17.2a2 2 0 0 0 1.7 3h15.8a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <path d="M12 8h.01" />
    </svg>
  );
}

export interface RuleCalloutProps {
  id?: string;
  variant?: string;
  title?: string;
  children?: ReactNode;
}

export function RuleCallout({
  id,
  variant,
  title,
  children,
}: RuleCalloutProps) {
  const normalized: "info" | "warn" =
    variant?.trim().toLowerCase() === "warn" ? "warn" : "info";
  const heading =
    title?.trim() || (normalized === "warn" ? "注意" : "提示");

  return (
    <aside
      className={`rule-callout rule-callout--${normalized}`}
      id={id}
      role="note"
    >
      <div className="rule-callout-header">
        <span className="rule-callout-icon">
          <CalloutGlyph variant={normalized} />
        </span>
        <span className="rule-callout-title">{heading}</span>
      </div>
      <div className="rule-callout-body">{children}</div>
    </aside>
  );
}

type ElementWithChildren = ReactElement<{ children?: ReactNode }>;

function isWhitespaceNode(node: ReactNode): boolean {
  return typeof node === "string" && node.trim() === "";
}

function textContent(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") {
    return String(node);
  }

  if (Array.isArray(node)) {
    return node.map(textContent).join("");
  }

  if (!isValidElement<{ children?: ReactNode }>(node)) {
    return "";
  }

  if (node.type === UnitBadge) {
    const props = node.props as { value?: unknown; unit?: unknown };
    return formatUnitText(
      props.value,
      typeof props.unit === "string" ? props.unit : "",
    );
  }

  if (node.type === ReferenceLink || node.type === HuijiWikiLink) {
    const props = node.props as { label?: unknown; target?: unknown };
    const label = typeof props.label === "string" ? props.label.trim() : "";
    const target =
      typeof props.target === "string" ? props.target.trim() : "";
    return label || target;
  }

  return textContent(node.props.children);
}

function highlightNode(node: ReactNode, query: string): ReactNode {
  if (typeof node === "string") {
    return highlightText(node, query);
  }

  if (typeof node === "number") {
    return highlightText(String(node), query);
  }

  if (Array.isArray(node)) {
    return Children.map(node, (child, index) => (
      <Fragment key={index}>{highlightNode(child, query)}</Fragment>
    ));
  }

  if (!isValidElement<{ children?: ReactNode }>(node)) {
    return node;
  }

  if (
    node.type === UnitBadge ||
    node.type === ReferenceLink ||
    node.type === HuijiWikiLink
  ) {
    return cloneElement(
      node as unknown as ReactElement<{
        highlight?: string;
        children?: ReactNode;
      }>,
      { highlight: query },
    );
  }

  const children = node.props.children;
  if (children === undefined || children === null) {
    return node;
  }

  return cloneElement(node, undefined, highlightNode(children, query));
}

function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

const TIMELINE_LV_LABEL = /^LV\s*(\d+)(?:\s*级)?$/i;

interface TimelineItemParts {
  label?: string;
  content: ReactNode;
}

const TIMELINE_LABEL_COLON = "：";

interface TimelineLabelState {
  found: boolean;
  label: string;
  atContentStart: boolean;
}

function appendTimelineContentText(
  text: string,
  state: TimelineLabelState,
): string[] {
  if (!state.found) {
    return [];
  }

  if (!state.atContentStart) {
    return text ? [text] : [];
  }

  const trimmed = text.replace(/^\s+/, "");
  if (!trimmed) {
    return [];
  }

  state.atContentStart = false;
  return [trimmed];
}

/** 提取首个段落/行内流中首个全角冒号前的文本作为标签，保留冒号后节点结构。 */
function splitTimelineLabelChildren(
  children: ReactNode,
  state: TimelineLabelState,
): ReactNode[] {
  const content: ReactNode[] = [];

  Children.forEach(children, (child) => {
    if (child === null || child === undefined || typeof child === "boolean") {
      return;
    }

    if (state.found) {
      if (typeof child === "string" || typeof child === "number") {
        content.push(
          ...appendTimelineContentText(String(child), state),
        );
        return;
      }

      if (isValidElement<{ children?: ReactNode }>(child)) {
        if (child.type === Fragment) {
          content.push(
            ...splitTimelineLabelChildren(child.props.children, state),
          );
        } else {
          state.atContentStart = false;
          content.push(child);
        }
      }
      return;
    }

    if (typeof child === "string" || typeof child === "number") {
      const text = String(child);
      const colonIndex = text.indexOf(TIMELINE_LABEL_COLON);

      if (colonIndex === -1) {
        state.label += text;
        return;
      }

      state.label += text.slice(0, colonIndex);
      state.found = true;
      state.atContentStart = true;
      content.push(
        ...appendTimelineContentText(
          text.slice(colonIndex + TIMELINE_LABEL_COLON.length),
          state,
        ),
      );
      return;
    }

    if (!isValidElement<{ children?: ReactNode }>(child)) {
      return;
    }

    if (child.type === Fragment) {
      content.push(
        ...splitTimelineLabelChildren(child.props.children, state),
      );
      return;
    }

    const childProps = child.props as { children?: ReactNode };
    const innerContent = splitTimelineLabelChildren(
      childProps.children,
      state,
    );
    if (state.found && innerContent.length > 0) {
      content.push(
        cloneElement(
          child as ReactElement<{ children?: ReactNode }>,
          undefined,
          ...innerContent,
        ),
      );
    }
  });

  return content;
}

function extractInlineTimelineLabel(children: ReactNode): TimelineItemParts {
  const state: TimelineLabelState = {
    found: false,
    label: "",
    atContentStart: false,
  };
  const content = splitTimelineLabelChildren(children, state);

  if (!state.found) {
    return { content: children };
  }

  const rawLabel = state.label.trim();
  if (!rawLabel) {
    return { content: children };
  }

  const lvMatch = TIMELINE_LV_LABEL.exec(rawLabel);
  return {
    label: lvMatch ? `LV${lvMatch[1]}` : rawLabel,
    content,
  };
}

function extractTimelineItem(children: ReactNode): TimelineItemParts {
  const nodes = Children.toArray(children);
  const firstIndex = nodes.findIndex((node) => !isWhitespaceNode(node));

  if (firstIndex === -1) {
    return { content: children };
  }

  const first = nodes[firstIndex];
  if (
    isValidElement<{ children?: ReactNode }>(first) &&
    first.type === "p"
  ) {
    const inner = extractInlineTimelineLabel(first.props.children);
    if (!inner.label) {
      return { content: children };
    }

    const replaced = nodes.slice();
    replaced[firstIndex] = cloneElement(first, undefined, inner.content);
    return { label: inner.label, content: replaced };
  }

  return extractInlineTimelineLabel(children);
}

function renderTimelineList(list: ElementWithChildren, key: string | number) {
  const items = Children.toArray(list.props.children).filter(
    (child): child is ElementWithChildren =>
      isValidElement<{ children?: ReactNode }>(child) && child.type === "li",
  );

  return (
    <ol className="rule-timeline-list" key={key}>
      {items.map((item, index) => {
        const { label, content } = extractTimelineItem(item.props.children);

        return (
          <li className="rule-timeline-item" key={item.key ?? index}>
            <span className="rule-timeline-dot" aria-hidden="true" />
            <div className="rule-timeline-body">
              <div className="rule-timeline-text">
                {label ? (
                  <span className="rule-timeline-level">{label}</span>
                ) : null}
                {content}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export interface RuleTimelineProps {
  children?: ReactNode;
}

export function RuleTimeline({ children }: RuleTimelineProps) {
  const content = Children.map(children, (child, index) => {
    if (!isValidElement<{ children?: ReactNode }>(child)) {
      return isWhitespaceNode(child) ? null : child;
    }

    if (child.type === "ul" || child.type === "ol") {
      return renderTimelineList(child, child.key ?? index);
    }

    return child;
  });

  return <div className="rule-timeline">{content}</div>;
}

function isElement(node: ReactNode): node is ElementWithChildren {
  return isValidElement<{ children?: ReactNode }>(node);
}

function isTag(node: ReactNode, tag: string): node is ElementWithChildren {
  return isElement(node) && node.type === tag;
}

function findElement(
  children: ReactNode,
  predicate: (element: ElementWithChildren) => boolean,
): ElementWithChildren | null {
  let found: ElementWithChildren | null = null;

  Children.forEach(children, (child) => {
    if (found || !isElement(child)) {
      return;
    }

    if (predicate(child)) {
      found = child;
    }
  });

  return found;
}

function tableRows(element: ElementWithChildren): ElementWithChildren[] {
  return Children.toArray(element.props.children).filter(
    (child): child is ElementWithChildren => isTag(child, "tr"),
  );
}

function tableCells(element: ElementWithChildren): ElementWithChildren[] {
  return Children.toArray(element.props.children).filter(
    (child): child is ElementWithChildren =>
      isTag(child, "td") || isTag(child, "th"),
  );
}

function cellText(cell: ElementWithChildren | undefined): string {
  return cell ? normalizeText(textContent(cell.props.children)) : "";
}

function isTableElement(node: ReactNode): node is ElementWithChildren {
  return (
    isElement(node) && (node.type === "table" || node.type === MarkdownTable)
  );
}

function DataTableGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M3 9h18M3 14h18M9 4v16M15 4v16" />
    </svg>
  );
}

function SearchGlyph() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4 4" />
    </svg>
  );
}

function ChevronGlyph() {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

type SortDirection = "asc" | "desc";

function SortGlyph({ direction }: { direction: SortDirection | null }) {
  return (
    <svg
      className="data-table-sort-icon"
      viewBox="0 0 16 16"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M8 2.5 4.5 6h7L8 2.5Z"
        fill="currentColor"
        opacity={direction === "asc" ? 1 : direction === "desc" ? 0.25 : 0.5}
      />
      <path
        d="M8 13.5 4.5 10h7l-3.5 3.5Z"
        fill="currentColor"
        opacity={direction === "desc" ? 1 : direction === "asc" ? 0.25 : 0.5}
      />
    </svg>
  );
}

interface DataTableRow {
  element: ElementWithChildren;
  cells: ElementWithChildren[];
  texts: string[];
  order: number;
}

interface DataTableFilterGroup {
  column: string;
  index: number;
  values: string[];
}

type DataTableFilterState = "include" | "exclude";
type DataTableFilterSelections = Record<
  string,
  Record<string, DataTableFilterState>
>;
type DataTableFilterMode = "and" | "or";

interface DataTableSortState {
  index: number;
  direction: SortDirection;
}

interface SortKey {
  numeric: number | null;
  text: string;
}

function parseDataTableFilters(value?: string): string[] {
  if (!value) {
    return [];
  }

  const names = value
    .split(/[,，、;；]+/)
    .map((name) => normalizeText(name))
    .filter(Boolean);

  return Array.from(new Set(names));
}

function resolveDataTableFilterNames(
  value: string | undefined,
  headerTexts: string[],
): string[] {
  const names = parseDataTableFilters(value);
  const normalizedHeaders = headerTexts.map(normalizeText);
  const resolved: string[] = [];

  for (const name of names) {
    if (normalizedHeaders.includes(name)) {
      resolved.push(name);
      continue;
    }

    const parts = name
      .split(/\s+/)
      .map((part) => normalizeText(part))
      .filter(Boolean);

    if (
      parts.length > 1 &&
      parts.every((part) => normalizedHeaders.includes(part))
    ) {
      resolved.push(...parts);
    } else {
      resolved.push(name);
    }
  }

  return Array.from(new Set(resolved));
}

function parseSortKey(text: string): SortKey {
  const match = /-?(?:\d+(?:\.\d+)?|\.\d+)/.exec(text);

  return {
    numeric: match ? Number(match[0]) : null,
    text,
  };
}

function compareSortKeys(left: SortKey, right: SortKey): number {
  if (left.numeric !== null && right.numeric !== null) {
    if (left.numeric !== right.numeric) {
      return left.numeric - right.numeric;
    }
  } else if (left.numeric !== null) {
    return -1;
  } else if (right.numeric !== null) {
    return 1;
  }

  return left.text.localeCompare(right.text, "zh-Hans-CN", {
    numeric: true,
    sensitivity: "base",
  });
}

export interface RuleDataTableProps {
  id?: string;
  title?: string;
  filters?: string;
  children?: ReactNode;
}

export function RuleDataTable({
  id,
  title,
  filters,
  children,
}: RuleDataTableProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [density, setDensity] = useState<"comfortable" | "compact">(
    "comfortable",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilters, setSelectedFilters] =
    useState<DataTableFilterSelections>({});
  const [filterMode, setFilterMode] = useState<DataTableFilterMode>("and");
  const [sort, setSort] = useState<DataTableSortState | null>(null);

  const tableElement = findElement(children, (child) => isTableElement(child));

  if (!tableElement) {
    return (
      <div className="data-table" id={id}>
        {children}
      </div>
    );
  }

  const tableChildren = tableElement.props.children;
  const tbody =
    findElement(tableChildren, (child) => child.type === "tbody") ?? null;

  if (!tbody) {
    return (
      <div className="data-table" id={id}>
        {children}
      </div>
    );
  }

  const thead = findElement(tableChildren, (child) => child.type === "thead");
  const headerRow = thead ? tableRows(thead)[0] : undefined;
  const headerCells = headerRow ? tableCells(headerRow) : [];
  const headerTexts = headerCells.map(cellText);
  const rows: DataTableRow[] = tableRows(tbody).map((row, order) => {
    const cells = tableCells(row);

    return {
      element: row,
      cells,
      texts: cells.map(cellText),
      order,
    };
  });

  const filterGroups: DataTableFilterGroup[] = [];
  for (const column of resolveDataTableFilterNames(filters, headerTexts)) {
    const index = headerTexts.findIndex(
      (text) => normalizeText(text) === column,
    );

    if (index === -1) {
      continue;
    }

    const values: string[] = [];
    const seen = new Set<string>();

    for (const row of rows) {
      const value = row.texts[index] ?? "";
      if (value && !seen.has(value)) {
        seen.add(value);
        values.push(value);
      }
    }

    if (values.length > 0) {
      filterGroups.push({ column, index, values });
    }
  }

  const normalizedQuery = searchQuery.trim();
  const lowerQuery = normalizedQuery.toLowerCase();
  const includeConditions: Array<{ index: number; values: string[] }> = [];
  const excludeConditions: Array<{ index: number; values: string[] }> = [];

  for (const group of filterGroups) {
    const state = selectedFilters[group.column];
    if (!state) {
      continue;
    }

    const includes: string[] = [];
    const excludes: string[] = [];

    for (const [value, filterState] of Object.entries(state)) {
      if (filterState === "include") {
        includes.push(value);
      } else {
        excludes.push(value);
      }
    }

    if (includes.length > 0) {
      includeConditions.push({ index: group.index, values: includes });
    }

    if (excludes.length > 0) {
      excludeConditions.push({ index: group.index, values: excludes });
    }
  }

  const hasActiveFilters = Object.values(selectedFilters).some(
    (state) => Object.keys(state).length > 0,
  );
  const hasActiveConditions =
    normalizedQuery.length > 0 || hasActiveFilters;

  const filteredRows = rows.filter((row) => {
    if (
      lowerQuery &&
      !row.texts.some((text) => text.toLowerCase().includes(lowerQuery))
    ) {
      return false;
    }

    for (const condition of excludeConditions) {
      if (condition.values.includes(row.texts[condition.index] ?? "")) {
        return false;
      }
    }

    if (includeConditions.length > 0) {
      const matchesInclude = (condition: {
        index: number;
        values: string[];
      }) => condition.values.includes(row.texts[condition.index] ?? "");

      const includeMatch =
        filterMode === "or"
          ? includeConditions.some(matchesInclude)
          : includeConditions.every(matchesInclude);

      if (!includeMatch) {
        return false;
      }
    }

    return true;
  });

  let visibleRows = filteredRows;
  if (sort) {
    const direction = sort.direction === "asc" ? 1 : -1;
    visibleRows = [...filteredRows].sort((left, right) => {
      const result = compareSortKeys(
        parseSortKey(left.texts[sort.index] ?? ""),
        parseSortKey(right.texts[sort.index] ?? ""),
      );

      if (result !== 0) {
        return result * direction;
      }

      return left.order - right.order;
    });
  }

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedFilters({});
  };

  const toggleFilter = (column: string, value: string) => {
    setSelectedFilters((previous) => {
      const currentColumn = previous[column] ?? {};
      const currentState = currentColumn[value];
      const nextColumn = { ...currentColumn };

      if (!currentState) {
        nextColumn[value] = "include";
      } else if (currentState === "include") {
        nextColumn[value] = "exclude";
      } else {
        delete nextColumn[value];
      }

      const updated = { ...previous };

      if (Object.keys(nextColumn).length > 0) {
        updated[column] = nextColumn;
      } else {
        delete updated[column];
      }

      return updated;
    });
  };

  const cycleSort = (index: number) => {
    setSort((previous) => {
      if (!previous || previous.index !== index) {
        return { index, direction: "asc" };
      }

      if (previous.direction === "asc") {
        return { index, direction: "desc" };
      }

      return null;
    });
  };

  const resolvedTitle = title?.trim() || "数据表";
  const header = (
    <thead>
      <tr>
        {headerCells.map((cell, index) => {
          const direction =
            sort && sort.index === index ? sort.direction : null;
          const label = headerTexts[index] ?? "";

          return cloneElement(
            cell as unknown as ReactElement<Record<string, unknown>>,
            {
              key: cell.key ?? index,
              scope: "col",
              "aria-sort":
                direction === "asc"
                  ? "ascending"
                  : direction === "desc"
                    ? "descending"
                    : "none",
              onClick: () => cycleSort(index),
            },
            <button
              type="button"
              className="data-table-sort-button"
              onClick={(event) => {
                event.stopPropagation();
                cycleSort(index);
              }}
              title={label ? `按「${label}」排序` : "排序"}
            >
              <span className="data-table-sort-label">
                {highlightNode(cell.props.children, normalizedQuery)}
              </span>
              <SortGlyph direction={direction} />
            </button>,
          );
        })}
      </tr>
    </thead>
  );
  const body = (
    <tbody>
      {visibleRows.length > 0 ? (
        visibleRows.map((row) =>
          cloneElement(
            row.element as unknown as ReactElement<Record<string, unknown>>,
            { key: row.element.key ?? row.order },
            row.cells.map((cell, cellIndex) =>
              cloneElement(
                cell as unknown as ReactElement<Record<string, unknown>>,
                { key: cell.key ?? cellIndex },
                highlightNode(cell.props.children, normalizedQuery),
              ),
            ),
          ),
        )
      ) : (
        <tr className="data-table-empty-row">
          <td
            className="data-table-empty-cell"
            colSpan={Math.max(headerCells.length, 1)}
          >
            <div className="data-table-empty" role="status" aria-live="polite">
              <p className="data-table-empty-title">没有找到匹配的行</p>
              <p className="data-table-empty-text">
                试试调整搜索关键字或筛选条件。
              </p>
              <button
                type="button"
                className="data-table-reset"
                onClick={resetFilters}
              >
                重置筛选
              </button>
            </div>
          </td>
        </tr>
      )}
    </tbody>
  );

  return (
    <section
      id={id}
      className={`data-table${
        density === "compact" ? " data-table--compact" : ""
      }`}
      aria-label={resolvedTitle}
    >
      <div className="data-table-toolbar">
        <div className="data-table-toolbar-main">
          <button
            type="button"
            className="data-table-heading-button"
            aria-expanded={!collapsed}
            onClick={() => setCollapsed((previous) => !previous)}
            title={collapsed ? "点击展开数据表" : "点击收起数据表"}
          >
            <span className="data-table-icon" aria-hidden="true">
              <DataTableGlyph />
            </span>
            <span className="data-table-title">{resolvedTitle}</span>
            <span className="data-table-count">
              显示 {visibleRows.length} / 共 {rows.length} 条
            </span>
            <span
              className={`data-table-chevron${
                collapsed ? " is-collapsed" : ""
              }`}
              aria-hidden="true"
            >
              <ChevronGlyph />
            </span>
          </button>
          <div className="data-table-actions">
            {hasActiveConditions ? (
              <button
                type="button"
                className="data-table-reset"
                onClick={resetFilters}
              >
                重置筛选
              </button>
            ) : null}
            <div
              className="data-table-density"
              role="group"
              aria-label="行高"
            >
              <button
                type="button"
                className={`data-table-density-button${
                  density === "comfortable" ? " is-active" : ""
                }`}
                aria-pressed={density === "comfortable"}
                onClick={() => setDensity("comfortable")}
              >
                舒适
              </button>
              <button
                type="button"
                className={`data-table-density-button${
                  density === "compact" ? " is-active" : ""
                }`}
                aria-pressed={density === "compact"}
                onClick={() => setDensity("compact")}
              >
                紧凑
              </button>
            </div>
          </div>
        </div>
        {collapsed ? null : (
          <div className="data-table-toolbar-controls">
            <label className="data-table-search">
              <span className="data-table-search-icon" aria-hidden="true">
                <SearchGlyph />
              </span>
              <input
                className="data-table-search-input"
                type="search"
                value={searchQuery}
                placeholder="搜索所有列…"
                aria-label="搜索表格内容"
                autoComplete="off"
                spellCheck={false}
                onChange={(event) => setSearchQuery(event.target.value)}
              />
            </label>
            {filterGroups.length > 0 ? (
              <>
                <div className="data-table-filter-meta">
                  {filterGroups.length > 1 ? (
                    <div
                      className="data-table-filter-mode"
                      role="group"
                      aria-label="跨列筛选逻辑"
                      title="同一列内多选为 OR；跨列的包含条件可选择全部满足或任一满足。排除条件始终生效。"
                    >
                      <span className="data-table-filter-mode-label">
                        跨列逻辑
                      </span>
                      <div className="data-table-filter-mode-options">
                        <button
                          type="button"
                          className={`data-table-filter-mode-button${
                            filterMode === "and" ? " is-active" : ""
                          }`}
                          aria-pressed={filterMode === "and"}
                          onClick={() => setFilterMode("and")}
                        >
                          全部满足
                        </button>
                        <button
                          type="button"
                          className={`data-table-filter-mode-button${
                            filterMode === "or" ? " is-active" : ""
                          }`}
                          aria-pressed={filterMode === "or"}
                          onClick={() => setFilterMode("or")}
                        >
                          任一满足
                        </button>
                      </div>
                    </div>
                  ) : null}
                  <span className="data-table-filter-hint">
                    点击标签循环：包含 → 排除 → 清除
                  </span>
                </div>
                <div className="data-table-filters">
                  {filterGroups.map((group) => (
                    <div
                      className="data-table-filter-group"
                      key={group.column}
                    >
                      <span className="data-table-filter-label">
                        {group.column}
                      </span>
                      <div
                        className="data-table-filter-options"
                        role="group"
                        aria-label={`按${group.column}筛选`}
                      >
                        {group.values.map((value) => {
                          const state = selectedFilters[group.column]?.[value];
                          const stateLabel =
                            state === "include"
                              ? "包含"
                              : state === "exclude"
                                ? "排除"
                                : "未筛选";
                          const nextLabel =
                            state === undefined
                              ? "包含"
                              : state === "include"
                                ? "排除"
                                : "清除";

                          return (
                            <button
                              type="button"
                              className={`data-table-filter-pill${
                                state === "include"
                                  ? " is-include"
                                  : state === "exclude"
                                    ? " is-exclude"
                                    : ""
                              }`}
                              data-filter-state={state ?? "none"}
                              aria-pressed={state !== undefined}
                              aria-label={`${value}，${stateLabel}；点击切换为${nextLabel}`}
                              title={`${value}：${stateLabel}（点击切换为${nextLabel}）`}
                              key={value}
                              onClick={() =>
                                toggleFilter(group.column, value)
                              }
                            >
                              {state === "include" ? (
                                <span
                                  className="data-table-filter-glyph"
                                  aria-hidden="true"
                                >
                                  ✓
                                </span>
                              ) : null}
                              {state === "exclude" ? (
                                <span
                                  className="data-table-filter-glyph"
                                  aria-hidden="true"
                                >
                                  −
                                </span>
                              ) : null}
                              <span className="data-table-filter-text">
                                {value}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        )}
      </div>
      {collapsed ? null : (
        <div className="data-table-scroll overflow-x-auto">
          <table className="data-table-table">
            {header}
            {body}
          </table>
        </div>
      )}
    </section>
  );
}
