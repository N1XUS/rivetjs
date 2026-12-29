import { attachTvShelves } from "@rivetjs/cdk/tv-remote";
import type { TvShelvesController } from "@rivetjs/cdk/tv-remote";
import { onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../../utils/part-props.ts";
import { TvRemoteContext } from "../context.ts";
import type { TvRemoteScreenActions } from "../screens.ts";
import { SLOTS } from "../slots.ts";
import { ShelvesContext } from "./context.ts";
import type { ShelvesContextValue, TvRemoteShelvesState, TvShelfItem } from "./context.ts";
import { createShelvesFocus, START } from "./focus.ts";
import type { ShelvesFocusProps } from "./focus.ts";
import { TvRemoteOpened } from "./opened.tsx";
import { TvRemoteRows } from "./shelf.tsx";

/** Props of `TvRemote.Shelves`: rows of pictures, which one has the focus, and what is open. */
export interface TvRemoteShelvesProps<T extends TvShelfItem = TvShelfItem>
  extends ElementProps<"div">, ShelvesFocusProps<T> {
  /** The parts, with anything of yours over them. @default Rows and Opened */
  children?: PartChildren<TvRemoteShelvesState<T>>;
  /** How much of the opened one was seen, 0 to 1. */
  progress?: number;
}

/** A picture of the screen made of rows. It listens to the remote around it, and works without one. */
export function TvRemoteShelves<T extends TvShelfItem = TvShelfItem>(
  props: TvRemoteShelvesProps<T>,
): JSX.Element {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultFocused",
    "defaultOpen",
    "focused",
    "isOpen",
    "onFocusedChange",
    "onOpenChange",
    "progress",
    "ref",
    "rows",
  ]);
  const remote = useContext(TvRemoteContext);
  const root = createRef<HTMLDivElement>();
  const { focus, isOpen, item, open, place } = createShelvesFocus<T>(local);
  const isAwake = signal(false);

  /** Reads what is drawn: the focused place, whether it is open, and the rows. */
  const read = () => ({ place: place(), isOpen: isOpen(), rows: local.rows });
  let shown = untrack(read);
  let controller: TvShelvesController | undefined;
  /** The behaviour of the rows, attached when somebody uses the remote first. */
  const attach = (): TvShelvesController | undefined => {
    const element = untrack(root);
    if (!element || controller) return element && controller;
    isAwake.set(true);
    controller = attachTvShelves(element, {
      get place() {
        return shown.place;
      },
      get isOpen() {
        return shown.isOpen;
      },
    });
    return controller;
  };
  const screen: TvRemoteScreenActions = {
    move(direction, steps) {
      // An opened picture is left downwards, like a sheet.
      if (isOpen()) return direction === "down" ? open(false) : undefined;
      const next = attach()?.next(direction, steps);
      if (next) focus(next);
    },
    select() {
      if (isOpen()) return false;
      attach();
      open(true);
      return true;
    },
    back: () => open(false),
    home() {
      open(false);
      focus(START);
    },
    lean: (x, y) => attach()?.lean(x, y),
  };
  const removeScreen = remote?.screens.add(screen);
  clientEffect(
    () => {
      const next = read();
      const isSamePlace = next.place.row === shown.place.row && next.place.column === shown.place.column;
      if (isSamePlace && next.rows === shown.rows && next.isOpen === shown.isOpen) return;
      const attached = attach();
      shown = next;
      attached?.refresh();
    },
    { when: "interaction" },
  );
  onCleanup(() => {
    removeScreen?.();
    controller?.destroy();
  });

  const state: TvRemoteShelvesState<T> = {
    rows: () => local.rows,
    item,
    isOpen,
    progress: () => local.progress,
    close: () => untrack(() => open(false)),
  };
  const context: ShelvesContextValue = {
    shelves: state,
    place,
    isAwake,
    hasProgress: () => local.progress !== undefined,
  };
  return (
    <div
      role="group"
      data-slot="tv-remote-shelves"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.shelves, local.class)}
      data-open={isOpen() ? "" : undefined}
      data-tv-shelves=""
    >
      <Provider token={ShelvesContext} value={context}>
        {local.children === undefined ? (
          <>
            <TvRemoteRows />
            <TvRemoteOpened />
          </>
        ) : (
          renderChildren(local.children, state)
        )}
      </Provider>
      <span role="status" class={SLOTS.status()}>
        {item()?.title}
      </span>
    </div>
  );
}
