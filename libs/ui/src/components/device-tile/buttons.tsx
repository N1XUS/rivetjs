import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Power, X } from "lucide";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";
import type { DeviceTileState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `DeviceTile.Switch`, the round button. */
export interface DeviceTileSwitchProps extends ElementProps<"button"> {
  /** What stands in the button. @default a power sign. The ring of a timer stays around it. */
  children?: PartChildren<DeviceTileState>;
}

/** The round button that switches the device. */
export const DeviceTileSwitch = (props: DeviceTileSwitchProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick"]);
  const { isDisabled, isTimed, name, tile } = useTile("DeviceTile.Switch");
  return (
    <button
      type="button"
      role="switch"
      aria-label={name()}
      data-slot="device-tile-switch"
      {...rest}
      aria-busy={tile.asked() !== undefined ? "true" : undefined}
      aria-checked={tile.wanted()}
      class={composeSlotClassName(SLOTS.power, local.class)}
      data-device-power=""
      data-timed={isTimed() ? "true" : undefined}
      disabled={isDisabled() || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) tile.toggle();
      }}
    >
      <svg aria-hidden="true" class={SLOTS.ring()} viewBox="0 0 48 48">
        <circle cx="24" cy="24" r="22.5" />
      </svg>
      {local.children === undefined ? <Icon icon={Power} /> : renderChildren(local.children, tile)}
    </button>
  );
};

/** All of the tile: a press anywhere opens it. Write it first, what comes after lies over it. */
export const DeviceTileOpenButton = (props: ElementProps<"button">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "disabled", "onClick"]);
  const { isDisabled, labels, name, tile } = useTile("DeviceTile.OpenButton");
  return (
    <button
      type="button"
      aria-label={labels().open(name())}
      data-slot="device-tile-open"
      {...rest}
      aria-expanded={tile.isOpen()}
      class={composeSlotClassName(SLOTS.expand, local.class)}
      data-device-expand=""
      disabled={isDisabled() || !!local.disabled}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) tile.open();
      }}
    />
  );
};

/** Props of `DeviceTile.CloseButton`, the cross of an open tile. */
export interface DeviceTileCloseButtonProps extends ElementProps<"button"> {
  /** What stands in the button. @default a cross */
  children?: Content;
}

/** Closes the tile. There only while it is open. */
export const DeviceTileCloseButton = (props: DeviceTileCloseButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick"]);
  const { labels, tile } = useTile("DeviceTile.CloseButton");
  return (
    <button
      type="button"
      aria-label={labels().close}
      data-slot="device-tile-close"
      {...rest}
      class={composeSlotClassName(SLOTS.close, local.class)}
      data-device-close=""
      onClick={(event) => {
        if (appFirst(local.onClick, event)) tile.close();
      }}
    >
      {local.children ?? <Icon icon={X} />}
    </button>
  );
};
