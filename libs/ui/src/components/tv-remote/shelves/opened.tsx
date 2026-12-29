import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../../utils/part-props.ts";
import { styleOf } from "../../../utils/given-style.ts";
import type { Drawn } from "../context.ts";
import { SLOTS } from "../slots.ts";
import { useShelves } from "./context.ts";
import type { TvRemoteShelvesState, TvShelfItem } from "./context.ts";

/** Props of `TvRemote.Opened`: what fills the screen. */
export interface TvRemoteOpenedProps<T extends TvShelfItem = TvShelfItem> extends ElementProps<"div"> {
  /** What stands on the open picture. @default its picture, title and `progress` */
  children?: PartChildren<Drawn<TvRemoteShelvesState<T>>>;
}

/** The focused picture when it is open. It grows out of its place on the shelf and goes back there. */
export function TvRemoteOpened<T extends TvShelfItem = TvShelfItem>(
  props: TvRemoteOpenedProps<T>,
): JSX.Element {
  const [local, rest] = splitLive(props, ["children", "class", "style"]);
  const { hasProgress, shelves } = useShelves("TvRemote.Opened");
  const isVisible = untrack(shelves.isOpen);
  /** Our picture, title and progress, for an app that adds to them. */
  const drawn = (): Content => (
    <>
      <img alt="" src={shelves.item()?.src} />
      <span class={SLOTS.caption()} dir="auto">
        {shelves.item()?.title}
      </span>
      {hasProgress() ? (
        <span class={SLOTS.progress()}>
          <i style={{ transform: `scaleX(${shelves.progress() ?? 0})` }} />
        </span>
      ) : null}
    </>
  );
  return (
    <div
      aria-hidden="true"
      data-slot="tv-remote-opened"
      {...rest}
      class={composeSlotClassName(SLOTS.full, local.class)}
      data-tv-full=""
      style={{ ...styleOf(local.style), visibility: isVisible ? "visible" : "hidden" }}
    >
      {local.children === undefined
        ? drawn()
        : renderChildren(local.children, { ...shelves, defaultChildren: drawn } as never)}
    </div>
  );
}
