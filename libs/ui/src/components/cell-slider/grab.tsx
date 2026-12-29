import type { Gesture } from "@rivetjs/cdk/gestures";
import {
  SliderStateContext,
  isSliderDisabled,
  sliderPageSize,
  isThumbDragging,
  isThumbSnapping,
} from "@rivetjs/cdk/slider";
import { attachSliderGrab } from "@rivetjs/cdk/slider/grab";
import { onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { levelsOf } from "./context.ts";
import type { Cell } from "./context.ts";
import { createToggle } from "./toggle.ts";

/** Released below this share of the way, the cell is off. */
const OFF = 0.04;

/** Props of the track that is grabbed anywhere. */
interface CellSliderGrabProps {
  /** The cell around it, for what a tap and the keys do. */
  cell: Cell;
  /** The class of the track, ours and the app's together. */
  class?: string;
  /** The fill and the thumb. */
  children?: Content;
}

/** Which way an arrow key goes: `1` up, `-1` down, nothing for any other key. Left and right follow the page. */
const wayOf = (key: string, track: Element): number | undefined => {
  const sideways = { ArrowRight: 1, ArrowLeft: -1 }[key];
  if (sideways === undefined) return { ArrowUp: 1, ArrowDown: -1 }[key];
  return getComputedStyle(track).direction === "rtl" ? -sideways : sideways;
};

/** The track of `tap="toggle"`: the finger takes it where it is, and a tap turns it off and on. */
export const CellSliderGrab = (props: CellSliderGrabProps): JSX.Element => {
  const state = useContext(SliderStateContext)!;
  const { cell } = props;
  const track = createRef<HTMLDivElement>();
  const toggle = createToggle(state, cell);
  let grab: Gesture | undefined;

  /** Starts to listen to the finger, once. The first press does it when nothing did before. */
  const attach = (): Gesture | undefined => {
    const element = untrack(track);
    if (!element) return undefined;
    return (grab ??= attachSliderGrab(element, state, {
      body: element.parentElement,
      startsBelow: OFF,
      onGrab: toggle.remember,
      onTap: toggle.press,
    }));
  };
  clientEffect(() => void attach(), { when: "interaction" });
  onCleanup(() => grab?.destroy());

  /** Goes by `keyStep` with an arrow key. With Shift it goes by as many of them as a page key. Without one the slider takes the key itself. */
  const goByArrow = (event: KeyboardEvent): void => {
    const step = untrack(cell.keyStep);
    const way = step && wayOf(event.key, track()!);
    if (!step || !way || untrack(() => isSliderDisabled(state))) return;
    event.preventDefault();
    event.stopPropagation();
    const page = event.shiftKey ? Math.max(1, Math.round(untrack(() => sliderPageSize(state)) / step)) : 1;
    toggle.stepBy(step, way * page);
  };

  /** Enter and Space do what a tap does. Held down they do it once. */
  const goByKey = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== "Enter" && event.key !== " ") return goByArrow(event);
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat) toggle.press();
  };

  return (
    <div
      ref={track}
      class={props.class}
      data-dragging={isThumbDragging(state, 0) ? "true" : undefined}
      data-slot="cell-slider-track"
      data-snapping={isThumbSnapping(state, 0) ? "true" : undefined}
      style={{ touchAction: "pan-y", ...levelsOf(state, cell) }}
      onKeyDownCapture={goByKey}
      onPointerDown={(event) => attach()?.press(event)}
    >
      {props.children}
    </div>
  );
};
