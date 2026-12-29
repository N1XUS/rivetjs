import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";
import type { SensorTileState } from "./context.ts";

const SLOTS = sensorTileVariants();

/** Props of `SensorTile.Name`, where or what the sensor is. */
export interface SensorTileNameProps extends ElementProps<"span"> {
  /** What stands in its place. @default the `name` of the tile. It stays the name for a screen reader. */
  children?: PartChildren<SensorTileState>;
}

/** The name of the sensor, as it is seen. */
export const SensorTileName = (props: SensorTileNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { name, tile } = useTile("SensorTile.Name");
  return (
    <span
      data-slot="sensor-tile-name"
      {...rest}
      class={composeSlotClassName(SLOTS.name, local.class)}
      data-sensor-name=""
    >
      {local.children === undefined ? name() : renderChildren(local.children, tile)}
    </span>
  );
};

/** Props of `SensorTile.Value`, the large words. */
export interface SensorTileValueProps extends ElementProps<"span"> {
  /** What stands in its place. @default the value in words, or the title of the alarm */
  children?: PartChildren<SensorTileState>;
}

/** The large words. As a row, next to an alarm, they are smaller: write sizes in it in `em`. */
export const SensorTileValue = (props: SensorTileValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { start, tile } = useTile("SensorTile.Value");
  const isOurs = untrack(() => local.children) === undefined;
  const { value } = start();
  const state: SensorTileState = {
    ...tile,
    defaultChildren: () => (
      <span class={SLOTS.text()} data-sensor-value-text="">
        {start().value}
      </span>
    ),
  };
  return (
    <span
      data-slot="sensor-tile-value"
      {...rest}
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-sensor-value=""
      data-sensor-value-text={isOurs ? "" : undefined}
    >
      {isOurs ? value : renderChildren(local.children, state)}
    </span>
  );
};

/** Props of `SensorTile.Note`, the line under the value. */
export interface SensorTileNoteProps extends ElementProps<"span"> {
  /** What stands in its place. @default the worst or last moment, the time somebody reads, or what the alarm says */
  children?: PartChildren<SensorTileState>;
}

/** One line under the value. */
export const SensorTileNote = (props: SensorTileNoteProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { start, tile } = useTile("SensorTile.Note");
  const isOurs = untrack(() => local.children) === undefined;
  const { note, noteLevel } = start();
  const state: SensorTileState = {
    ...tile,
    defaultChildren: () => (
      <span class={SLOTS.text()} data-sensor-note-text="">
        {start().note}
      </span>
    ),
  };
  return (
    <span
      data-slot="sensor-tile-note"
      {...rest}
      class={composeSlotClassName(SLOTS.note, local.class)}
      data-level={noteLevel}
      data-sensor-note=""
      data-sensor-note-text={isOurs ? "" : undefined}
    >
      {isOurs ? note : renderChildren(local.children, state)}
    </span>
  );
};

/** Props of `SensorTile.Extra`, a piece of the app. */
export interface SensorTileExtraProps extends ElementProps<"span"> {
  /** The piece itself: an icon, a battery, a second value. */
  children?: PartChildren<SensorTileState>;
}

/** A piece of yours on the tile. Place it with `class`. While the tile is a row it is hidden. */
export const SensorTileExtra = (props: SensorTileExtraProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { tile } = useTile("SensorTile.Extra");
  return (
    <span
      data-slot="sensor-tile-extra"
      {...rest}
      class={composeSlotClassName(SLOTS.extra, local.class)}
      data-sensor-extra=""
    >
      {renderChildren(local.children, tile)}
    </span>
  );
};
