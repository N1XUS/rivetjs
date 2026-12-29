// Ported from react-aria `useSlider`, `useSliderThumb`, slider utils (packages/react-aria/src/slider/useSlider.ts,
// useSliderThumb.ts, utils.ts), Apache-2.0, © Adobe.
// Rivet:
// - `useSlider(props, state, trackRef)` → `sliderProps(props, state)` (`{ labelProps, groupProps, trackProps,
//   outputProps }`), `useSliderThumb(opts, state)` → `sliderThumbProps(opts, state)` (`{ thumbProps, inputProps,
//   labelProps, isDragging, isFocused, isDisabled }`): attribute bags, changing values as accessors (R2 functions:
//   this module is `.tsx`). RA's handlers are free functions `sliderTrack<Event>(event, props, state, track)` /
//   `sliderThumb<Event>(event, opts, state)`; the component binds them from inline arrows and feeds the move
//   callbacks (`sliderTrackMove*`, `sliderThumbMove*`) into `useMove` (`../interactions/move.tsx`).
// - `sliderData` (WeakMap keyed by the state) → `state.refs.data` (plain JSON on the state: survives resume).
// - React refs (`realTimeTrackDraggingIndex`, `currentPosition`, `currentPointer`) → `state.refs.track` /
//   `state.refs.thumbs[index]` (plain JSON, created on first use); global listeners live in a browser WeakMap.
// - `trackRef` / `inputRef` → the elements: track = the handler's `currentTarget` / `opts.trackRef()`; inputs are
//   found by their ids (`getSliderThumbId`).
// - The thumb's "focus the input when it becomes the focused thumb" effect runs where `setFocusedThumb` is called
//   (track press), not as an effect.
// - `setThumbEditable(index, !isDisabled)` ("immediately register editability") runs in `sliderThumbProps`.
// - Deviation (user decision 2026-10-08, `SliderProps.snap`, default `"release"`): pointer drags (thumb and
//   track) also record the free pointer position (`setThumbDragPercent`); the thumb style positions with
//   `getThumbPositionPercent` (the animated position while it snaps to the step after release: `Motion1D` in
//   `state.ts`, no CSS transition) and carries `data-snapping` meanwhile. Keyboard / programmatic changes are stepped.
/*
 * Copyright 2020 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

import { batch, untrack } from "@rivetjs/reactivity";
import { holdTouch, reserveTouch } from "../gestures/touch.ts";
import { clamp } from "../utils/index.ts";
import { setInteractionModality } from "../interactions/focus-visible.tsx";
import { focusBlur, focusFocus } from "../interactions/focus.tsx";
import { keyboardKeyDown, keyboardKeyUp } from "../interactions/keyboard.tsx";
import type { MoveEndEvent, MoveMoveEvent, MoveStartEvent } from "../interactions/move.tsx";
import { focusWithoutScrolling, getEventTarget, getOwnerDocument, getOwnerWindow, read, type MaybeAccessor } from "../interactions/utils.ts";
import { labelProps as ariaLabelProps } from "../label/behaviour.ts";
import { onFormReset } from "../form/behaviour.ts";
import {
  decrementThumb,
  getPercentValue,
  getValuePercent,
  getThumbMaxValue,
  getThumbMinValue,
  getThumbPercent,
  getThumbPositionPercent,
  getThumbValueLabel,
  incrementThumb,
  isThumbDragging,
  isThumbEditable,
  isSliderDisabled,
  isThumbSnapping,
  setFocusedThumb,
  setThumbDragPercent,
  endThumbSnap,
  getFormattedValue,
  setThumbDragging,
  setThumbEditable,
  setThumbPercent,
  setThumbValue,
  sliderOrientation,
  sliderPageSize,
  sliderStep,
  sliderValues,
  type Orientation,
  type SliderProps,
  type SliderState,
} from "./state.ts";
import type { SliderStand } from "./motion.ts";
import { cachedIntl } from "../i18n/intl-cache.ts";

type Bag = Record<string, unknown>;

export interface AriaSliderProps<T = number | number[]> extends SliderProps<T> {
  id?: string;
  /** The content of the visible label (RA `label`; truthy = a label renders). */
  label?: unknown;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-details"?: string;
  /** Rivet: text direction (RA `useLocale().direction`). */
  direction?: MaybeAccessor<"ltr" | "rtl" | undefined>;
}

export interface SliderAria {
  /** Props for the label element. */
  labelProps: Bag;
  /** Props for the root element of the slider component; groups slider inputs. */
  groupProps: Bag;
  /** Props for the track element. */
  trackProps: Bag;
  /** Props for the output element, displaying the value of the slider thumbs. */
  outputProps: Bag;
}

/** RA `sliderData` entry: the label id (thumb ids derive from it) and the slider's describedby / details. */
export interface SliderData {
  id: string;
  "aria-describedby"?: string;
  "aria-details"?: string;
}

interface TrackDrag {
  /** RA `realTimeTrackDraggingIndex`. */
  index: number | null;
  /** RA `currentPosition`. */
  position: number | null;
  /** RA `currentPointer`. */
  pointer: number | null | undefined;
  /** Rivet: length of the track when the drag began, kept while a `motion` may stretch it. */
  size?: number;
}

interface ThumbDrag {
  position: number | null;
  pointer: number | undefined;
  size?: number;
}

type SliderRefs = SliderState["refs"] & { data?: SliderData; track?: TrackDrag; thumbs?: Record<number, ThumbDrag>; stand?: SliderStand };
const refs = (state: SliderState) => state.refs as SliderRefs;

const trackDrag = (state: SliderState): TrackDrag => (refs(state).track ??= { index: null, position: null, pointer: undefined });
const thumbDrag = (state: SliderState, index: number): ThumbDrag => ((refs(state).thumbs ??= {})[index] ??= { position: null, pointer: undefined });

export function getSliderThumbId(state: SliderState, index: number): string {
  const data = refs(state).data;
  if (!data) {
    throw new Error("Unknown slider state");
  }

  return `${data.id}-${index}`;
}

// Browser-only: the window listeners of a pending track / thumb press (RA useGlobalListeners).
const listeners = new WeakMap<object, (() => void)[]>();
function addGlobalListeners(owner: object, win: Window, onUp: (e: Event) => void): void {
  const list = listeners.get(owner) ?? [];
  listeners.set(owner, list);
  for (const type of ["mouseup", "pointerup", "pointercancel"]) {
    win.addEventListener(type, onUp, false);
    list.push(() => win.removeEventListener(type, onUp, false));
  }
}
function removeGlobalListeners(owner: object): void {
  for (const remove of listeners.get(owner)?.splice(0) ?? []) remove();
}

/** Pixels a finger moves before it is clear what it wants. */
const SLOP = 6;
/** Browser-only: ends the wait of a finger that has not decided yet. */
const waiting = new WeakMap<object, () => void>();
/** On a thumb the slider gets the benefit of the doubt: a finger that lands there wants to pull it, also when it slants. */
const ON_THUMB = 0.5;
const ON_TRACK = 0.8;

/**
 * Rivet: a finger that comes down on a slider may be about to scroll the page, so nothing changes before it is clear: along the
 * track it drags (from where it came down), across the track the page has it, lifted in place it is a tap. Mouse and pen act at once.
 * A drag keeps the finger however it drifts: `touch-action` alone does not, iOS starts to scroll and takes it away.
 * A thumb the finger is on says so meanwhile (`data-touched`).
 */
function whenMeant(e: PointerEvent, owner: object, vertical: boolean, isDisabled: boolean, act: () => void, thumb?: Element): void {
  if (e.pointerType !== "touch") return act();
  // No mouse events after a tap. This does not keep the page from scrolling.
  e.preventDefault();
  e.stopPropagation();
  waiting.get(owner)?.();
  const win = getOwnerWindow(getEventTarget(e));
  const types = ["pointermove", "pointerup", "pointercancel"];
  const isAlong = (dx: number, dy: number) => {
    const [along, across] = vertical ? [dy, dx] : [dx, dy];
    return Math.abs(along) > Math.abs(across) * (thumb ? ON_THUMB : ON_TRACK);
  };
  let isDrag: boolean | undefined;
  if (!isDisabled) {
    holdTouch(e, (dx, dy) => isDrag ?? isAlong(dx, dy));
    thumb?.setAttribute("data-touched", "true");
  }
  const stop = () => {
    waiting.delete(owner);
    thumb?.removeAttribute("data-touched");
    for (const type of types) win.removeEventListener(type, onEvent as EventListener, true);
  };
  const onEvent = (event: PointerEvent) => {
    if (event.pointerId !== e.pointerId) return;
    const dx = event.clientX - e.clientX;
    const dy = event.clientY - e.clientY;
    const isStill = Math.hypot(dx, dy) < SLOP;
    if (isStill && event.type === "pointermove") return;
    stop();
    isDrag = event.type !== "pointercancel" && isAlong(dx, dy);
    // The listeners `act` adds to the window hear this same event: these run while it is on its way down, those on its way up.
    if (event.type === "pointercancel") return;
    // A tap grabs and sets in one update: a thumb that is held already would jump there instead of travelling.
    if (isStill) batch(act);
    else if (isDrag) act();
  };
  for (const type of types) win.addEventListener(type, onEvent as EventListener, true);
  waiting.set(owner, stop);
}

/** `touch-action` of track and thumb: the page keeps the direction across the track. */
export const sliderTouchAction = (orientation: Orientation): "pan-x" | "pan-y" => (orientation === "vertical" ? "pan-x" : "pan-y");

const isServer = typeof document === "undefined";
/**
 * The same for a thumb. In a page from the server nobody can keep a slanted first drag from turning into a scroll: iOS decides that when
 * the finger lands, before any script. So that one touch of a thumb is always the slider's; the browser writes the other value once it is awake.
 */
export const sliderThumbTouchAction = (orientation: Orientation, isDisabled: MaybeAccessor<boolean | undefined>): "none" | "pan-x" | "pan-y" =>
  isServer && !read(isDisabled) ? "none" : sliderTouchAction(orientation);

// A part's own `orientation` (value or live accessor) wins over the slider's (live: read now).
const isVertical = (state: SliderState, orientation?: MaybeAccessor<Orientation | undefined>) => (read(orientation) ?? sliderOrientation(state)) === "vertical";

/** `aria-orientation` of a thumb input: its own value, else the slider's (a returned arrow when the slider's is live). */
function orientationAttr(own: Orientation | undefined, state: SliderState): Orientation | (() => Orientation) {
  if (own) return own;
  return state.live?.orientation ? liveOrientation(state) : state.orientation;
}
function liveOrientation(state: SliderState): () => Orientation {
  return () => sliderOrientation(state);
}
/** The thumb input's `step`: the value, or a returned arrow when the slider's `step` is live. */
function stepAttr(state: SliderState): number | (() => number) {
  return state.live?.step ? liveStep(state) : state.step;
}
function liveStep(state: SliderState): () => number {
  return () => sliderStep(state);
}

/** Inline style of the track (a returned arrow when the slider's orientation is live). */
function trackStyle(own: MaybeAccessor<Orientation | undefined>, state: SliderState): Bag | (() => Bag) {
  const isLive = typeof own === "function" || (!own && state.live?.orientation);
  return isLive ? liveTrackStyle(own, state) : { position: "relative", touchAction: sliderTouchAction(own ?? state.orientation) };
}
function liveTrackStyle(own: MaybeAccessor<Orientation | undefined>, state: SliderState): () => Bag {
  return () => ({ position: "relative", touchAction: sliderTouchAction(isVertical(state, own) ? "vertical" : "horizontal") });
}

/**
 * Provides the behavior and accessibility implementation for a slider component representing one or
 * more values (RA `useSlider`). The track element (handler `currentTarget`) provides the "length" of the
 * track and accepts click and drag motions: the closest thumb follows them.
 */
export function sliderProps<T extends number | number[]>(props: AriaSliderProps<T>, state: SliderState): SliderAria {
  const { labelProps, fieldProps } = ariaLabelProps(props);

  // Attach id of the label to the state so it can be accessed by the thumbs.
  refs(state).data = {
    id: (labelProps.id ?? fieldProps.id)!,
    "aria-describedby": props["aria-describedby"],
    "aria-details": props["aria-details"],
  };

  let label: Bag = labelProps;
  if (labelProps.for) {
    // Ideally the `for` attribute should point to the first thumb, but VoiceOver on iOS
    // causes this to override the `aria-labelledby` on the thumb. This causes the first
    // thumb to only be announced as the slider label rather than its individual name as well.
    // See https://bugs.webkit.org/show_bug.cgi?id=172464.
    // Rivet: the handler is an inline arrow of an object literal (resumable; a closure assigned afterwards is not).
    const { for: _for, ...rest } = labelProps;
    label = { ...rest, onClick: (e: MouseEvent) => sliderLabelClick(e, state) };
  }

  return {
    labelProps: label,
    // The root element of the Slider will have role="group" to group together
    // all the thumb inputs in the Slider.  The label of the Slider will
    // be used to label the group.
    groupProps: {
      role: "group",
      ...fieldProps,
    },
    trackProps: {
      style: trackStyle(props.orientation, state),
    },
    outputProps: {
      for: () =>
        sliderValues(state)
          .map((_, index) => getSliderThumbId(state, index))
          .join(" "),
      "aria-live": "off",
    },
  };
}

/** RA label `onClick`: Safari does not focus `<input type="range">` on a label click; focus the first thumb (focus ring shown). */
export function sliderLabelClick(event: MouseEvent, state: SliderState): void {
  (getOwnerDocument(getEventTarget(event)).getElementById(getSliderThumbId(state, 0)) as HTMLElement | null)?.focus();
  setInteractionModality("keyboard");
}

function focusThumb(state: SliderState, index: number, from: EventTarget | null): void {
  const input = getOwnerDocument(from).getElementById(getSliderThumbId(state, index)) as HTMLElement | null;
  if (input) focusWithoutScrolling(input);
}

function onDownTrack(
  e: Event,
  props: AriaSliderProps<any>,
  state: SliderState,
  track: Element,
  id: number | undefined,
  clientX: number,
  clientY: number,
): void {
  // We only trigger track-dragging if the user clicks on the track itself and nothing is currently being dragged.
  const values = untrack(() => sliderValues(state));
  if (track && !isSliderDisabled(state) && values.every((_, i) => !untrack(() => isThumbDragging(state, i)))) {
    const vertical = isVertical(state, props.orientation);
    // Find the closest thumb
    const { start: trackPosition, size } = trackSpan(track, vertical);
    const clickPosition = vertical ? clientY : clientX;
    const offset = clickPosition - trackPosition;
    let percent = offset / size;
    if (read(props.direction) === "rtl" || vertical) {
      percent = 1 - percent;
    }
    const value = getPercentValue(state, percent);

    // to find the closet thumb we split the array based on the first thumb position to the "right/end" of the click.
    let closestThumb;
    const split = values.findIndex((v) => value - v < 0);
    if (split === 0) {
      // If the index is zero then the closetThumb is the first one
      closestThumb = split;
    } else if (split === -1) {
      // If no index is found they've clicked past all the thumbs
      closestThumb = values.length - 1;
    } else {
      const lastLeft = values[split - 1]!;
      const firstRight = values[split]!;
      // Pick the last left/start thumb, unless they are stacked on top of each other, then pick the right/end one
      if (Math.abs(lastLeft - value) < Math.abs(firstRight - value)) {
        closestThumb = split - 1;
      } else {
        closestThumb = split;
      }
    }

    const drag = trackDrag(state);
    // Confirm that the found closest thumb is editable, not disabled, and move it
    if (closestThumb >= 0 && isThumbEditable(state, closestThumb)) {
      // Don't unfocus anything
      e.preventDefault();

      drag.index = closestThumb;
      setFocusedThumb(state, closestThumb);
      // RA useSliderThumb effect: the focused thumb focuses its input.
      focusThumb(state, closestThumb, track);
      drag.pointer = id;

      setThumbDragging(state, drag.index, true);
      setThumbValue(state, closestThumb, value);
      // Rivet (snap: "release"): the thumb jumps to the pointer, not to the step.
      setThumbDragPercent(state, closestThumb, clamp(percent, 0, 1));

      removeGlobalListeners(drag);
      addGlobalListeners(drag, getOwnerWindow(track), (event) => onUpTrack(event, state));
    } else {
      drag.index = null;
    }
  }
}

function onUpTrack(e: Event, state: SliderState): void {
  const drag = trackDrag(state);
  if ((e as PointerEvent).pointerId === drag.pointer) {
    if (drag.index != null) {
      setThumbDragging(state, drag.index, false);
      drag.index = null;
    }
    removeGlobalListeners(drag);
  }
}

/** RA track `onMouseDown`. */
export function sliderTrackMouseDown(e: MouseEvent, props: AriaSliderProps<any>, state: SliderState, track: Element): void {
  if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey) {
    return;
  }
  onDownTrack(e, props, state, track, undefined, e.clientX, e.clientY);
}

/** RA track `onPointerDown`. */
export function sliderTrackPointerDown(e: PointerEvent, props: AriaSliderProps<any>, state: SliderState, track: Element): void {
  if (e.pointerType === "mouse" && (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey)) {
    return;
  }
  onDownTrack(e, props, state, track, e.pointerId, e.clientX, e.clientY);
}

/** Rivet: track `pointerdown` as a whole, with the move that follows (`move`: `moveProps().moveProps.onPointerDown`). A finger waits, see `whenMeant`. */
export function sliderTrackPress(e: PointerEvent, props: AriaSliderProps<any>, state: SliderState, move: (e: PointerEvent) => void): void {
  const track = e.currentTarget as Element;
  whenMeant(
    e,
    trackDrag(state),
    untrack(() => isVertical(state, props.orientation)),
    untrack(() => isSliderDisabled(state)),
    () => {
      sliderTrackPointerDown(e, props, state, track);
      move(e);
    },
  );
}

/** RA track useMove `onMoveStart`. */
export function sliderTrackMoveStart(_e: MoveStartEvent, state: SliderState): void {
  const drag = trackDrag(state);
  drag.position = null;
  drag.size = undefined;
}

/** RA track useMove `onMove`. */
export function sliderTrackMove({ deltaX, deltaY }: MoveMoveEvent, props: AriaSliderProps<any>, state: SliderState, track: Element | null): void {
  if (!track) {
    return;
  }
  const drag = trackDrag(state);
  const vertical = isVertical(state, props.orientation);
  const size = trackSize(track, vertical, drag, state);

  if (drag.position == null && drag.index != null) {
    // Rivet: from the free position (track press with snap: "release"), else the stepped one (upstream).
    drag.position = untrack(() => getThumbPositionPercent(state, drag.index!)) * size;
  }

  let delta = vertical ? deltaY : deltaX;
  if (vertical || read(props.direction) === "rtl") {
    delta = -delta;
  }

  drag.position = (drag.position ?? 0) + delta;

  if (drag.index != null) {
    const percent = clamp(drag.position / size, 0, 1);
    setThumbPercent(state, drag.index, percent);
    setThumbDragPercent(state, drag.index, percent);
    pullPastEnd(state, drag.index, drag.position, size, vertical, read(props.direction) === "rtl", track);
  }
}

function trackSize(track: Element, vertical: boolean, drag: { size?: number }, state: SliderState): number {
  if (state.motion && drag.size) return drag.size;
  return (drag.size = trackSpan(track, vertical).size);
}

/**
 * The way of the thumbs on the screen. Rivet: without the borders of the track. Percentages of a thumb count from inside them, and a
 * track may have them to make room for the thumb at its ends; counted over the whole track, the thumb falls behind the finger.
 */
function trackSpan(track: Element, vertical: boolean): { start: number; size: number } {
  const { height, width, top, left } = track.getBoundingClientRect();
  const { borderTopWidth, borderBottomWidth, borderLeftWidth, borderRightWidth } = getOwnerWindow(track).getComputedStyle(track);
  const [start, size, before, after] = vertical ? [top, height, borderTopWidth, borderBottomWidth] : [left, width, borderLeftWidth, borderRightWidth];
  const [first, last] = [parseFloat(before) || 0, parseFloat(after) || 0];
  if (!first && !last) return { start, size };
  const laidOut = (track as HTMLElement)[vertical ? "offsetHeight" : "offsetWidth"];
  // Borders are given in pixels of the page, the rectangle in those of the screen: something around it may be scaled.
  const scale = laidOut ? size / laidOut : 1;
  return { start: start + first * scale, size: size - (first + last) * scale };
}

/** Rivet: tells the motion how far past an end of the track a thumb is pulled. A thumb stopped by its neighbour is not at an end. */
function pullPastEnd(state: SliderState, index: number, position: number, size: number, vertical: boolean, isRtl: boolean, track: Element): void {
  const beyond = state.motion?.beyond;
  if (!beyond) return;
  const isLast = index === untrack(() => sliderValues(state)).length - 1;
  const distance = position < 0 && index === 0 ? position : position > size && isLast ? position - size : 0;
  beyond(track as HTMLElement, distance, vertical, isRtl && !vertical);
}

const decimalSign = (locale: string): string =>
  cachedIntl(Intl.NumberFormat, locale)
    .formatToParts(0.5)
    .find((part) => part.type === "decimal")?.value ?? ".";

/**
 * Rivet: how the slider stands in the markup of the server, for its motion: called while the component is created, so before a page
 * that wakes up because of a new value has written it.
 */
export function sliderRemember(state: SliderState): SliderStand | undefined {
  const { data } = refs(state);
  const was = data && state.motion?.remember?.(data.id);
  if (!was) return undefined;
  const { text, values } = was;
  return untrack(() => ({
    places: values.map((value) => getValuePercent(state, value)),
    values,
    labels: state.format ? [] : values.map((value) => getFormattedValue(state, value)),
    text,
    held: [],
  }));
}

/** Rivet: tells the motion what has changed. Runs in an effect, after the bindings have written the new places. */
export function sliderShown(page: Document, state: SliderState, direction: AriaSliderProps["direction"], first: SliderStand | undefined): void {
  const values = sliderValues(state);
  const places = values.map((_, i) => getThumbPositionPercent(state, i));
  const held = state.draggings();
  const before = refs(state).stand ?? first;
  const isSame = (a: readonly unknown[], b: readonly unknown[]) => a.length === b.length && a.every((value, i) => (value || 0) === (b[i] || 0));
  if (before && isSame(places, before.places) && isSame(values, before.values) && held.every((value, i) => value === !!before.held[i])) return;
  if (!refs(state).stand) {
    // Slanted drags are ours as well: Chrome wants to know before the finger lands. The track covers its thumbs.
    const track = page
      .getElementById(getSliderThumbId(state, 0))
      ?.closest('[style*="touch-action"]')
      ?.parentElement?.closest<HTMLElement>('[style*="touch-action"]');
    if (track) reserveTouch(track);
  }
  const labels = values.map((_, i) => getThumbValueLabel(state, i));
  const now = (refs(state).stand = { places, values, labels, held });
  if (!before) return;
  untrack(() =>
    state.motion?.moved(page, {
      ...now,
      before,
      ids: values.map((_, i) => getSliderThumbId(state, i)),
      isVertical: isVertical(state),
      isRtl: read(direction) === "rtl",
      isStepped: state.snap === "drag",
      decimal: () => decimalSign(state.locale),
      onRest: () => values.forEach((_, i) => endThumbSnap(state, i)),
    }),
  );
}

/** RA track useMove `onMoveEnd`. */
export function sliderTrackMoveEnd(_e: MoveEndEvent, state: SliderState): void {
  const drag = trackDrag(state);
  if (drag.index != null) {
    setThumbDragging(state, drag.index, false);
    drag.index = null;
  }
}

// ---- useSliderThumb ----

export interface AriaSliderThumbProps {
  /**
   * The orientation of the Slider.
   *
   * @deprecated - pass to the slider instead.
   * @default 'horizontal'
   */
  orientation?: Orientation;
  /** Whether the Thumb is disabled (a value, or an accessor that stays live). */
  isDisabled?: MaybeAccessor<boolean | undefined>;
  /**
   * Index of the thumb within the slider.
   *
   * @default 0
   */
  index?: number;
  /** @deprecated */
  isRequired?: boolean;
  /** @deprecated */
  isInvalid?: boolean;
  /** @deprecated */
  validationState?: "valid" | "invalid";
  /** The content of the thumb's visible label (truthy = a label renders). */
  label?: unknown;
  /** Whether the element should receive focus on render. */
  autoFocus?: boolean;
  name?: string;
  form?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-details"?: string;
  "aria-errormessage"?: string;
  onFocus?: (e: FocusEvent) => void;
  onBlur?: (e: FocusEvent) => void;
  onFocusChange?: (isFocused: boolean) => void;
  onKeyDown?: (e: KeyboardEvent) => void;
  onKeyUp?: (e: KeyboardEvent) => void;
  /** Rivet: text direction (RA `useLocale().direction`). */
  direction?: MaybeAccessor<"ltr" | "rtl" | undefined>;
}

export interface AriaSliderThumbOptions extends AriaSliderThumbProps {
  /** The track element (RA `trackRef`). */
  trackRef: () => Element | null | undefined;
  /** The thumb's input element (RA `inputRef`); default: found by id. */
  inputRef?: () => HTMLInputElement | null | undefined;
}

export interface SliderThumbAria {
  /** Props for the root thumb element; handles the dragging motion. */
  thumbProps: Bag;
  /** Props for the visually hidden range input element. */
  inputProps: Bag;
  /** Props for the label element for this thumb (optional). */
  labelProps: Bag;
  /** Whether this thumb is currently being dragged. */
  isDragging: () => boolean;
  /** Whether the thumb is currently focused. */
  isFocused: () => boolean;
  /** Whether the thumb is disabled (at creation; `isSliderThumbDisabled(opts, state)` reads the current value). */
  isDisabled: boolean;
}

/** `data-rk` of the thumb input: every key `sliderThumbKeyDown` / the keyboard `useMove` handles. */
const THUMB_KEYS = "ArrowLeft ArrowRight ArrowUp ArrowDown PageUp PageDown Home End";
const thumbIndex = (opts: AriaSliderThumbOptions) => opts.index ?? 0;
const thumbDisabled = (opts: AriaSliderThumbOptions, state: SliderState) => !!read(opts.isDisabled) || isSliderDisabled(state);
/** Whether the thumb is disabled now (its own or the slider's `isDisabled`, live accessors read). */
export const isSliderThumbDisabled = thumbDisabled;
/** Whether the thumb's / slider's `isDisabled` is a live accessor (live props P5): the bags then hold accessors. */
const liveDisabled = (opts: AriaSliderThumbOptions, state: SliderState) => typeof opts.isDisabled === "function" || !!state.disabled;

// Returned arrows (resumable symbols): an arrow inside a conditional expression is not R2-wrapped.
/** `enabled` while the thumb is enabled, else `undefined` (live `isDisabled`). */
function liveThumbAttr<V>(opts: AriaSliderThumbOptions, state: SliderState, enabled: V): () => V | undefined {
  return () => (thumbDisabled(opts, state) ? undefined : enabled);
}
/** `true` while the thumb is disabled, else `undefined` (live `isDisabled`). */
function liveThumbDisabledAttr(opts: AriaSliderThumbOptions, state: SliderState): () => true | undefined {
  return () => thumbDisabled(opts, state) || undefined;
}

/** Provides behavior and accessibility for a thumb of a slider component (RA `useSliderThumb`). */
export function sliderThumbProps(opts: AriaSliderThumbOptions, state: SliderState): SliderThumbAria {
  const index = thumbIndex(opts);
  const { isRequired, validationState, isInvalid, name, form } = opts;
  const ownOrientation = opts.orientation;
  const isDisabled = untrack(() => thumbDisabled(opts, state));
  const live = liveDisabled(opts, state);
  const data = refs(state).data!;
  const { labelProps, fieldProps } = ariaLabelProps({
    ...opts,
    id: getSliderThumbId(state, index),
    "aria-labelledby": `${data.id} ${opts["aria-labelledby"] ?? ""}`.trim(),
  });

  // Immediately register editability with the state (Rivet: a live `isDisabled` keeps the thumb editable and
  // the handlers / state setters check the current value instead).
  setThumbEditable(state, index, live || !isDisabled);

  const describedBy = [data["aria-describedby"], opts["aria-describedby"]].filter(Boolean).join(" ");
  const details = [data["aria-details"], opts["aria-details"]].filter(Boolean).join(" ");
  // We install mouse handlers for the drag motion on the thumb div, but
  // not the key handler for moving the thumb with the slider.  Instead,
  // we focus the range input, and let the browser handle the keyboard
  // interactions; we then listen to input's onChange to update state.
  return {
    inputProps: {
      ...fieldProps,
      type: "range",
      tabIndex: live ? liveThumbAttr(opts, state, 0) : !isDisabled ? 0 : undefined,
      min: () => getThumbMinValue(state, index),
      max: () => getThumbMaxValue(state, index),
      step: stepAttr(state),
      value: () => sliderValues(state)[index],
      name,
      form,
      disabled: live ? liveThumbDisabledAttr(opts, state) : isDisabled || undefined,
      autoFocus: opts.autoFocus,
      "aria-orientation": orientationAttr(ownOrientation, state),
      // Rivet: keys the thumb handles (shortcuts + useMove arrows): a cold keydown on a resumed page
      // keeps them from the native range input (which would move by its own page size) while the chunk loads.
      "data-rk": live ? liveThumbAttr(opts, state, THUMB_KEYS) : isDisabled ? undefined : THUMB_KEYS,
      "aria-valuetext": () => getThumbValueLabel(state, index),
      "aria-required": isRequired || undefined,
      "aria-invalid": isInvalid || validationState === "invalid" || undefined,
      "aria-errormessage": opts["aria-errormessage"],
      "aria-describedby": describedBy || undefined,
      "aria-details": details || undefined,
    },
    thumbProps: {
      style: () => {
        // Rivet: the free drag position with snap: "release" (= the stepped percent otherwise).
        let thumbPosition = getThumbPositionPercent(state, index);
        const vertical = isVertical(state, ownOrientation);
        if (vertical || read(opts.direction) === "rtl") {
          thumbPosition = 1 - thumbPosition;
        }
        return {
          position: "absolute",
          [vertical ? "top" : "left"]: `${thumbPosition * 100}%`,
          transform: "translate(-50%, -50%)",
          touchAction: sliderThumbTouchAction(vertical ? "vertical" : "horizontal", isDisabled),
        };
      },
      "data-snapping": () => isThumbSnapping(state, index) || undefined,
    },
    labelProps: { ...labelProps },
    isDragging: () => isThumbDragging(state, index),
    isDisabled,
    isFocused: () => state.focusedThumb() === index,
  };
}

function thumbInput(opts: AriaSliderThumbOptions, state: SliderState, from: EventTarget | null): HTMLInputElement | null {
  return opts.inputRef?.() ?? (getOwnerDocument(from).getElementById(getSliderThumbId(state, thumbIndex(opts))) as HTMLInputElement | null);
}

function focusInput(opts: AriaSliderThumbOptions, state: SliderState, from: EventTarget | null): void {
  const input = thumbInput(opts, state, from);
  if (input) focusWithoutScrolling(input);
}

/** keydown of the thumb (RA useKeyboard shortcuts PageUp / PageDown / Home / End; arrows go through useMove). */
export function sliderThumbKeyDown(e: KeyboardEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  if (thumbDisabled(opts, state)) return;
  const index = thumbIndex(opts);
  const keyboardUpdate = (cb: () => void) => {
    // remember to set this so that onChangeEnd is fired
    setThumbDragging(state, index, true);
    cb();
    setThumbDragging(state, index, false);
  };
  keyboardKeyDown(
    {
      shortcuts: {
        PageUp: () =>
          keyboardUpdate(() =>
            incrementThumb(
              state,
              index,
              untrack(() => sliderPageSize(state)),
            ),
          ),
        PageDown: () =>
          keyboardUpdate(() =>
            decrementThumb(
              state,
              index,
              untrack(() => sliderPageSize(state)),
            ),
          ),
        Home: () =>
          keyboardUpdate(() =>
            setThumbValue(
              state,
              index,
              untrack(() => getThumbMinValue(state, index)),
            ),
          ),
        End: () =>
          keyboardUpdate(() =>
            setThumbValue(
              state,
              index,
              untrack(() => getThumbMaxValue(state, index)),
            ),
          ),
      },
      allowRepeats: true,
    },
    e,
  );
}

/** RA thumb useMove `onMoveStart`. */
export function sliderThumbMoveStart(_e: MoveStartEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  if (thumbDisabled(opts, state)) return;
  const index = thumbIndex(opts);
  const drag = thumbDrag(state, index);
  drag.position = null;
  drag.size = undefined;
  setThumbDragging(state, index, true);
}

/** RA thumb useMove `onMove` (pointer drag, or arrow keys with `pointerType: 'keyboard'`). */
export function sliderThumbMove({ deltaX, deltaY, pointerType, shiftKey }: MoveMoveEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  const index = thumbIndex(opts);
  const track = opts.trackRef();
  if (!track) {
    return;
  }
  const vertical = untrack(() => isVertical(state, opts.orientation));
  const reverseX = read(opts.direction) === "rtl";
  const drag = thumbDrag(state, index);
  const size = trackSize(track, vertical, drag, state);

  if (drag.position == null) {
    drag.position = untrack(() => getThumbPercent(state, index)) * size;
  }
  if (pointerType === "keyboard") {
    if ((deltaX > 0 && reverseX) || (deltaX < 0 && !reverseX) || deltaY > 0) {
      decrementThumb(
        state,
        index,
        untrack(() => (shiftKey ? sliderPageSize(state) : sliderStep(state))),
      );
    } else {
      incrementThumb(
        state,
        index,
        untrack(() => (shiftKey ? sliderPageSize(state) : sliderStep(state))),
      );
    }
  } else {
    let delta = vertical ? deltaY : deltaX;
    if (vertical || reverseX) {
      delta = -delta;
    }

    drag.position += delta;
    const percent = clamp(drag.position / size, 0, 1);
    setThumbPercent(state, index, percent);
    setThumbDragPercent(state, index, percent);
    pullPastEnd(state, index, drag.position, size, vertical, !!reverseX, track);
  }
}

/** RA thumb useMove `onMoveEnd`. */
export function sliderThumbMoveEnd(_e: MoveEndEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  setThumbDragging(state, thumbIndex(opts), false);
}

function onDown(thumb: Element, opts: AriaSliderThumbOptions, state: SliderState, id?: number): void {
  const index = thumbIndex(opts);
  focusInput(opts, state, thumb);
  const drag = thumbDrag(state, index);
  drag.pointer = id;
  setThumbDragging(state, index, true);

  removeGlobalListeners(drag);
  addGlobalListeners(drag, getOwnerWindow(thumb), (event) => {
    if ((event as PointerEvent).pointerId === drag.pointer) {
      focusInput(opts, state, thumb);
      setThumbDragging(state, index, false);
      removeGlobalListeners(drag);
    }
  });
}

/** RA thumb `onMouseDown`. */
export function sliderThumbMouseDown(e: MouseEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  if (thumbDisabled(opts, state)) return;
  if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey) {
    return;
  }
  onDown(e.currentTarget as Element, opts, state);
}

/** RA thumb `onPointerDown`. */
export function sliderThumbPointerDown(e: PointerEvent, opts: AriaSliderThumbOptions, state: SliderState, thumb = e.currentTarget as Element): void {
  if (thumbDisabled(opts, state)) return;
  if (e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey) {
    return;
  }
  onDown(thumb, opts, state, e.pointerId);
}

/** Rivet: thumb `pointerdown` as a whole, with the move that follows (see `sliderTrackPress`). */
export function sliderThumbPress(e: PointerEvent, opts: AriaSliderThumbOptions, state: SliderState, move: (e: PointerEvent) => void): void {
  const thumb = e.currentTarget as Element;
  whenMeant(
    e,
    thumbDrag(state, thumbIndex(opts)),
    untrack(() => isVertical(state, opts.orientation)),
    untrack(() => thumbDisabled(opts, state)),
    () => {
      move(e);
      sliderThumbPointerDown(e, opts, state, thumb);
    },
    thumb,
  );
}

/** `change` / `input` of the range input: the browser moved the value (keyboard, assistive technology). */
export function sliderThumbInputChange(e: Event, opts: AriaSliderThumbOptions, state: SliderState): void {
  const input = getEventTarget(e) as HTMLInputElement;
  // RA useFormReset(inputRef, state.defaultValues[index], v => state.setThumbValue(index, v))
  const index = thumbIndex(opts);
  onFormReset(state.refs, input, () => setThumbValue(state, index, state.defaultValues[index]!));
  setThumbValue(state, index, parseFloat(input.value));
  // React re-renders the controlled range input with the snapped value.
  const value = String(untrack(() => sliderValues(state))[index]);
  if (input.value !== value) input.value = value;
}

/** focus of the range input (RA useFocusable: `setFocusedThumb(index)` + user focus events). */
export function sliderThumbFocus(e: FocusEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  focusFocus({ onFocus: (event) => (setFocusedThumb(state, thumbIndex(opts)), opts.onFocus?.(event)), onFocusChange: opts.onFocusChange }, e);
}

/** blur of the range input. */
export function sliderThumbBlur(e: FocusEvent, opts: AriaSliderThumbOptions, state: SliderState): void {
  focusBlur({ onBlur: (event) => (setFocusedThumb(state, undefined), opts.onBlur?.(event)), onFocusChange: opts.onFocusChange }, e);
}

/** keydown / keyup of the range input (RA useFocusable → useKeyboard with the user's handlers). */
export function sliderThumbInputKeyDown(e: KeyboardEvent, opts: AriaSliderThumbOptions, _state: SliderState): void {
  if (opts.onKeyDown) keyboardKeyDown({ onKeyDown: opts.onKeyDown }, e);
}
export function sliderThumbInputKeyUp(e: KeyboardEvent, opts: AriaSliderThumbOptions, _state: SliderState): void {
  if (opts.onKeyUp) keyboardKeyUp({ onKeyUp: opts.onKeyUp }, e);
}
