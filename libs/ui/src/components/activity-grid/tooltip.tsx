import { createEnterAnimation, createExitAnimationState, watchExitAnimation } from "@rivetjs/cdk/animation";
import type { ExitAnimationState } from "@rivetjs/cdk/animation";
import { attachGlide, attachTooltipMotion } from "@rivetjs/cdk/panel-motion";
import type { Glide, PanelMotionController } from "@rivetjs/cdk/panel-motion";
import { Portal, PortalContext } from "@rivetjs/cdk/portal";
import { overlayPosition } from "@rivetjs/cdk/position";
import type { PlacementAxis, PositionAria } from "@rivetjs/cdk/position";
import { signal, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { activityGridVariants } from "../../../styles/src/components/activity-grid/index.ts";
import { tooltipVariants } from "../../../styles/src/components/tooltip/index.ts";
import { renderChildren } from "../../utils/live.tsx";
import type { ActivityGridDayState } from "./types.ts";

const SLOTS = activityGridVariants();
const TOOLTIP = tooltipVariants();

/** What the tooltip needs. Screen readers do not get it: the square under it already has this name. */
interface TooltipProps {
  /** The square under the pointer or with the focus, `null` without one. */
  cell: () => HTMLElement | null;
  /** Draws what the app wants to show in place of the name. */
  content?: (day: () => ActivityGridDayState) => Content;
  /** Reads the day that a square stands for. */
  stateOf: (cell: HTMLElement) => ActivityGridDayState;
}

/** One tooltip for all days: it opens and closes as `Tooltip` does and glides from square to square. */
export const ActivityGridTooltip = (props: TooltipProps): JSX.Element => {
  const cell = props.cell;
  const exit = createExitAnimationState(() => cell() !== null);
  const mount = useContext(PortalContext);
  return (
    <Show when={() => cell() !== null || exit.isExiting()}>
      {() => (
        <Portal mount={mount}>
          <ActivityGridTooltipBox cell={cell} exit={exit} content={props.content} stateOf={props.stateOf} />
        </Portal>
      )}
    </Show>
  );
};

/** What the open tooltip needs besides the day. */
interface TooltipBoxProps extends TooltipProps {
  /** Keeps the box on the page until it has faded out. */
  exit: ExitAnimationState;
}

/** The box itself, which exists from the first day until it has faded out. */
const ActivityGridTooltipBox = (props: TooltipBoxProps): JSX.Element => {
  const { cell, content, exit, stateOf } = props;
  const day = content && signal(untrack(() => stateOf(cell()!)));
  const element = createRef<HTMLDivElement>();
  const text = signal(untrack(() => cell()?.getAttribute("aria-label") ?? ""));
  const side = signal<PlacementAxis | null>(null);
  let motion: PanelMotionController | undefined;
  let glide: Glide | undefined;
  let isClosing = false;
  watchExitAnimation(element, exit, () => {
    isClosing = true;
    return motion?.close();
  });
  const isEntering = createEnterAnimation(
    element,
    () => side() !== null,
    () => motion?.open(),
  );
  clientEffect(() => {
    const panel = element();
    if (!panel) return;
    motion = attachTooltipMotion(panel, {
      anchor: () => untrack(cell)?.getBoundingClientRect() ?? null,
      trigger: () => untrack(cell),
      placement: () => untrack(side),
    });
    return () => {
      motion?.destroy();
      glide?.destroy();
    };
  });
  /** Writes what the box says about a day. */
  const fill = (target: HTMLElement, overlay: HTMLElement): void => {
    if (day) {
      day.set(stateOf(target));
      return;
    }
    text.set(target.getAttribute("aria-label") ?? "");
    // Set before it is measured; the binding writes the same text later.
    overlay.textContent = untrack(text);
  };
  clientEffect(() => {
    const target = cell();
    const overlay = element();
    // Closed: the words and the place stay while it fades out.
    if (!target || !overlay) return;
    let position: PositionAria | undefined;
    let isOver = false;
    /** Writes the words first, because the place depends on their size. */
    const place = (): void => {
      fill(target, overlay);
      position = untrack(() =>
        overlayPosition({ target: () => target, overlay: () => overlay, placement: "top", offset: 6 }),
      );
    };
    /** Brings the box to the day: at once when it opens, gliding when it is open. */
    const show = (): void => {
      if (isOver) return;
      if (glide) glide.move(place);
      else {
        place();
        glide = attachGlide(overlay);
      }
      side.set(untrack(position!.placement));
      // Back on a square while it was going.
      if (isClosing) void motion?.open();
      isClosing = false;
    };
    // Content of the app is drawn by a signal, and inside an effect that would be after it was measured. Still before the next picture.
    if (day) queueMicrotask(show);
    else show();
    return () => {
      isOver = true;
      position?.dispose();
    };
  });
  return (
    <div
      ref={element}
      class={`${TOOLTIP.base()} ${SLOTS.tooltip()}`}
      aria-hidden="true"
      data-entering={isEntering() ? "true" : undefined}
      data-exiting={exit.isExiting() ? "true" : undefined}
      data-motion=""
      data-placement={side() ?? undefined}
      data-slot="activity-grid-tooltip"
    >
      {day ? renderChildren(content, day) : text()}
    </div>
  );
};
