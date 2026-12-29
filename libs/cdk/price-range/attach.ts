import { moveFocus, usesPointer } from "../gestures/index.tsx";
import { attachRangeDrag } from "./drag.ts";
import { createHandles } from "./handles.ts";
import { createMoves, RUN } from "./moves.ts";
import { listenToPage } from "./page-events.ts";
import { createParts, readGraph } from "./parts.ts";
import { createPicture } from "./picture.ts";
import type { Picture } from "./picture.ts";
import { countProducts, createRangeState, goalValue, isOnScale } from "./range-state.ts";
import { endsOf, nearestRange, priceShelf } from "./shelf.ts";
import { createSliderKeys } from "./slider-keys.ts";
import { createSpace } from "./space.ts";
import type { PriceRangeController, PriceRangeOptions } from "./types.ts";
import { createTyping } from "./typing.ts";
import { createWords } from "./words.ts";
import type { Words } from "./words.ts";

const controllers = new WeakMap<HTMLElement, PriceRangeController>();

/** A price range on a graph of the products. Its parts are listed in CLAUDE.md. */
export function attachPriceRange(root: HTMLElement, options: PriceRangeOptions): PriceRangeController {
  const existing = controllers.get(root);
  if (existing) return existing;

  const parts = createParts(root);
  const graph = readGraph(root);
  const { sliders } = graph;
  const space = createSpace(graph);
  const state = createRangeState(graph, options);
  const isSameScale = isOnScale(graph, state.shelf);

  const handles = createHandles(graph, state, space, {
    isPieces: () => picture.isPieces(),
    onFrame() {
      words.writeFields();
      picture.followHandles();
    },
  });
  const picture: Picture = createPicture({ graph, state, space, handles, options });
  const words: Words = createWords({ parts, graph, state, handles, options });
  const moves = createMoves({ state, space, handles, words, options });
  const typing = createTyping({ parts, state, handles, moves, words, options });
  const sliderKeys = createSliderKeys(graph, state, moves);
  const events = listenToPage(parts, graph, options, {
    sliderKeys,
    typing,
    clear: () => controller.clear(),
  });
  const drag =
    graph.graph && attachRangeDrag(graph.graph, { parts, graph, state, space, handles, moves, options });

  /** All that the shelf of products is made from. */
  const readSource = (): unknown[] => [
    options.values,
    options.counts,
    options.min,
    options.max,
    options.step,
  ];
  let source = readSource();

  /** Puts the present products on the shelf. On the same scale the curve bends to them. */
  function changeProducts(): void {
    const before = state.shelf;
    const shelf = priceShelf(options);
    const isSame =
      before.min === shelf.min && before.max === shelf.max && before.counts.length === shelf.counts.length;
    const value = isSame ? goalValue(state) : options.value;
    state.shelf = shelf;
    state.goal = endsOf(value, shelf);
    picture.forget();
    for (const slider of sliders) {
      slider.min = String(shelf.min);
      slider.max = String(shelf.max);
    }
    space.measure();
    handles.ends.set(...state.goal);
    handles.rest();
    if (isSame && !picture.isPieces()) picture.bendFrom(before);
    else picture.draw();
  }

  const controller: PriceRangeController = {
    get value() {
      return goalValue(state);
    },
    get count() {
      return countProducts(state, options);
    },
    press: (event) => drag?.press(event),
    cancel: () => drag?.cancel(),
    handle: events.handle,
    clear() {
      const hadFocus = parts.clearButtons.some((button) => button.contains(root.ownerDocument.activeElement));
      moves.go([state.shelf.min, state.shelf.max], RUN);
      // The button is of no use any more. A finger needs no focus.
      if (hadFocus && !usesPointer(root.ownerDocument)) moveFocus(sliders[1] ?? parts.fields[1]);
    },
    nearest() {
      const next = nearestRange(state.shelf, goalValue(state));
      if (next) moves.go(endsOf(next, state.shelf), {}, state.isExact);
    },
    show(value) {
      const next = endsOf(value, state.shelf);
      const isThere = next[0] === state.goal[0] && next[1] === state.goal[1];
      if (!state.isHeld && !state.editing && !isThere) moves.show(next);
    },
    refresh() {
      const next = readSource();
      if (next.some((value, i) => value !== source[i])) {
        source = next;
        changeProducts();
      }
      picture.showForm();
      for (const input of [...sliders, ...parts.fields])
        if (input) input.disabled = Boolean(options.isDisabled);
      if (options.isDisabled) drag?.cancel();
      words.writeAll();
    },
    destroy() {
      drag?.destroy();
      handles.ends.stop();
      picture.destroy();
      handles.rest();
      typing.destroy();
      words.destroy();
      events.destroy();
      controllers.delete(root);
    },
  };

  const showsProducts = picture.takeOver();
  if (!isSameScale || !showsProducts) {
    source = [];
    controller.refresh();
  }
  controllers.set(root, controller);
  return controller;
}
