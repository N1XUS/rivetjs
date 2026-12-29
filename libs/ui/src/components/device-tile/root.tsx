import { onCleanup, untrack, useContext } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import { createTileBehavior } from "./behavior.ts";
import type { TileFacts } from "./behavior.ts";
import { DeviceTileCloseButton, DeviceTileOpenButton, DeviceTileSwitch } from "./buttons.tsx";
import { DeviceTileContext, GroupContext } from "./context.ts";
import type { DeviceTileContextValue, DeviceTileState } from "./context.ts";
import { DeviceTileIcon, DeviceTileName, DeviceTileStatus } from "./face.tsx";
import { createOpenState } from "./open-state.ts";
import { DeviceTilePanel } from "./panel.tsx";
import { createDevicePower } from "./power.ts";
import { OWN_PROPS } from "./root-props.ts";
import type { DeviceTileRootProps } from "./root-props.ts";
import { SLOTS } from "./slots.ts";

/** A device that is switched by one press and opens into its details. One element, open or not. */
export const DeviceTileRoot = (props: DeviceTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, OWN_PROPS);
  const isLayout = untrack(() => typeof local.children === "function" && !isSlot(local.children));
  const canOpen = useContext(GroupContext) && untrack(() => local.children) !== undefined;
  const root = createRef<HTMLDivElement>();
  const power = createDevicePower(local);

  const { isOpen, setOpen } = createOpenState(local, canOpen);

  /** Reads what the behaviour of the tile depends on. */
  const read = (): TileFacts => ({ isOpen: isOpen(), isFinished: local.isFinished ?? false });
  const first = untrack(read);
  const behavior = createTileBehavior({ root, first, onClose: () => setOpen(false) });
  clientEffect(() => behavior.update(read()), { when: "interaction" });
  onCleanup(behavior.destroy);

  const tile: DeviceTileState = {
    value: () => local.value,
    wanted: power.wanted,
    state: power.face,
    status: power.status,
    progress: () => local.progress,
    isFinished: () => !!local.isFinished,
    asked: power.asked,
    isUnanswered: power.isUnanswered,
    isOpen,
    toggle: power.toggle,
    open() {
      if (!untrack(() => local.isDisabled)) setOpen(true);
    },
    close: () => setOpen(false),
    defaultChildren: () => (
      <>
        <DeviceTileIcon />
        <DeviceTileName />
        <DeviceTileStatus />
        <DeviceTileSwitch />
      </>
    ),
  };
  const context: DeviceTileContextValue = {
    tile,
    name: () => local.name,
    icon: () => local.icon,
    detail: () => local.detail,
    details: () => (isLayout ? undefined : (local.children as Content)),
    isDisabled: () => !!local.isDisabled,
    isTimed: () => !!local.isTimed,
    labels: power.labels,
  };
  return (
    <div
      data-slot="device-tile"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-device-tile=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-finished={local.isFinished ? "true" : undefined}
      data-open={first.isOpen ? "" : undefined}
      data-state={power.face()}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) behavior.attach()?.key(event);
      }}
      onPointerDown={() => void behavior.attach()}
    >
      <div class={SLOTS.face()} data-device-face="">
        <span aria-hidden="true" class={SLOTS.back()}>
          <span class={SLOTS.level()} data-device-level="">
            <span
              class={SLOTS.fill()}
              data-progress={local.progress === undefined ? undefined : ""}
              style={{ transform: `translateY(${(1 - power.level()) * 100}%)` }}
            />
          </span>
        </span>
        <Provider token={DeviceTileContext} value={context}>
          {isLayout ? (
            renderChildren(local.children, tile)
          ) : (
            <>
              {canOpen ? <DeviceTileOpenButton /> : null}
              <DeviceTileIcon />
              <DeviceTileName />
              <DeviceTileStatus />
              <DeviceTileSwitch />
              {canOpen ? (
                <>
                  <DeviceTileCloseButton />
                  <DeviceTilePanel />
                </>
              ) : null}
            </>
          )}
        </Provider>
        <span class={SLOTS.live()} role="status">
          {power.isUnanswered() || local.isFinished ? `${local.name}. ${power.status()}` : ""}
        </span>
      </div>
    </div>
  );
};
