import {
  Fragment,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { useDialogControl } from "../../lib/use-dialog";
import type { ReferenceCandidate } from "../../lib/references/resolve";
import { CloseIcon } from "./Icons";

interface ReferenceChooserProps {
  candidates: readonly ReferenceCandidate[];
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}

const VIEWPORT_MARGIN = 8;
const TRIGGER_GAP = 8;
const MOBILE_BREAKPOINT = 640;

/** 多个交叉引用候选时的浮层选择器（仅显示面包屑路径）。 */
export function ReferenceChooser({
  candidates,
  triggerRef,
  onClose,
}: ReferenceChooserProps) {
  const navigate = useNavigate();
  const panelRef = useRef<HTMLDivElement>(null);
  const firstOptionRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const [position, setPosition] = useState<CSSProperties>({
    left: 0,
    top: 0,
    visibility: "hidden",
  });

  useDialogControl({
    open: true,
    onClose,
    panelRef,
    initialFocusRef: firstOptionRef,
    focusDelay: 20,
  });

  useLayoutEffect(() => {
    const place = () => {
      const panel = panelRef.current;
      const trigger = triggerRef.current;
      if (!panel || !trigger) {
        return;
      }

      if (window.innerWidth <= MOBILE_BREAKPOINT) {
        setPosition({
          left: 12,
          right: 12,
          bottom: 12,
          top: "auto",
          width: "auto",
          maxWidth: "none",
          visibility: "visible",
        });
        return;
      }

      const panelRect = panel.getBoundingClientRect();
      const triggerRect = trigger.getBoundingClientRect();
      const maxLeft = Math.max(
        VIEWPORT_MARGIN,
        window.innerWidth - panelRect.width - VIEWPORT_MARGIN,
      );
      const left = Math.min(
        Math.max(VIEWPORT_MARGIN, triggerRect.left),
        maxLeft,
      );
      let top = triggerRect.bottom + TRIGGER_GAP;

      if (top + panelRect.height > window.innerHeight - VIEWPORT_MARGIN) {
        top = triggerRect.top - panelRect.height - TRIGGER_GAP;
      }
      top = Math.max(
        VIEWPORT_MARGIN,
        Math.min(top, window.innerHeight - panelRect.height - VIEWPORT_MARGIN),
      );

      setPosition({ left, top, visibility: "visible" });
    };

    place();
    const frame = window.requestAnimationFrame(place);
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [candidates.length, triggerRef]);

  const choose = (candidate: ReferenceCandidate) => {
    onClose();
    navigate({ pathname: candidate.page.path, hash: candidate.id });
  };

  const handleListKeyDown = (
    event: React.KeyboardEvent<HTMLDivElement>,
  ) => {
    if (
      event.key !== "ArrowDown" &&
      event.key !== "ArrowUp" &&
      event.key !== "Home" &&
      event.key !== "End"
    ) {
      return;
    }

    const options = Array.from(
      event.currentTarget.querySelectorAll<HTMLButtonElement>(
        ".reference-chooser-option",
      ),
    );
    if (options.length === 0) {
      return;
    }

    const current = options.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    let next = current;
    if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = options.length - 1;
    } else if (event.key === "ArrowDown") {
      next = (Math.max(current, 0) + 1) % options.length;
    } else {
      next = current <= 0 ? options.length - 1 : current - 1;
    }

    event.preventDefault();
    options[next]?.focus();
  };

  return createPortal(
    <div
      className="reference-chooser-layer"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        className="reference-chooser-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={position}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="reference-chooser-header">
          <span id={titleId} className="reference-chooser-title">
            选择跳转位置
          </span>
          <button
            type="button"
            className="reference-chooser-close"
            aria-label="关闭跳转选择"
            onClick={onClose}
          >
            <CloseIcon />
          </button>
        </div>
        <div
          className="reference-chooser-list"
          role="group"
          aria-label="可跳转的位置"
          onKeyDown={handleListKeyDown}
        >
          {candidates.map((candidate, index) => (
            <button
              key={`${candidate.page.id}:${candidate.id}`}
              ref={index === 0 ? firstOptionRef : undefined}
              type="button"
              className="reference-chooser-option"
              data-target-page={candidate.page.path}
              data-target-id={candidate.id}
              onClick={() => choose(candidate)}
            >
              {candidate.path.map((segment, segmentIndex) => (
                <Fragment key={`${segmentIndex}:${segment}`}>
                  {segmentIndex > 0 ? (
                    <span
                      className="reference-chooser-separator"
                      aria-hidden="true"
                    >
                      ›
                    </span>
                  ) : null}
                  <span className="reference-chooser-segment">{segment}</span>
                </Fragment>
              ))}
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
}
