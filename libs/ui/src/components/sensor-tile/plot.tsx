import { resumedId } from "@rivetjs/cdk/id";
import { SENSOR_BOX } from "@rivetjs/cdk/sensor-tile";
import { computed } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { sensorTileVariants } from "../../../styles/src/components/sensor-tile/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useTile } from "./context.ts";
import type { SensorTileState } from "./context.ts";

const SLOTS = sensorTileVariants();
/** A slot in which nothing was on is this tall, in pixels. All others are taller. */
const EMPTY_MARK = 5;

/** Props of `SensorTile.Plot`, the time under the finger. */
export interface SensorTilePlotProps extends ElementProps<"div"> {
  /** Your own drawing of the time, from its left edge to its right one. @default the line or the marks, and the dot */
  children?: PartChildren<SensorTileState>;
}

/** The time under the finger. Without it the whole tile is the time. */
export const SensorTilePlot = (props: SensorTilePlotProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { curve, hasLine, start, tile } = useTile("SensorTile.Plot");
  const { y } = start();
  /** Where the dot stands now: at the end of the line, or on the floor beside the marks. */
  const dot = {
    transform: `translate3d(100%, ${(hasLine ? (y ?? 0) : 1) * 100}%, 0)`,
    opacity: hasLine && y === undefined ? 0 : 1,
  };
  /** The strip where it is comfortable, in shares of the plot. */
  const band = () => {
    const strip = curve()?.band;
    return strip && { top: `${strip.top * 100}%`, height: `${strip.height * 100}%` };
  };
  /** Our drawing, also for an app that puts something around it. */
  const drawing = (): Content => (
    <>
      {band() ? <span class={SLOTS.band()} style={band()} /> : null}
      {hasLine ? <Line /> : <Marks />}
      <span class={SLOTS.dot()} data-sensor-dot="" style={dot} />
    </>
  );
  return (
    <div
      aria-hidden="true"
      data-slot="sensor-tile-plot"
      {...rest}
      class={composeSlotClassName(SLOTS.plot, local.class)}
      data-sensor-plot=""
    >
      {local.children === undefined
        ? drawing()
        : renderChildren(local.children, { ...tile, defaultChildren: drawing })}
    </div>
  );
};

/** What was measured as a line, with a window for its bright part up to the finger. */
const Line = (): JSX.Element => {
  const { curve } = useTile("SensorTile.Plot");
  const ink = resumedId();
  return (
    <>
      <svg
        class={SLOTS.line()}
        data-sensor-line=""
        preserveAspectRatio="none"
        viewBox={`0 0 ${SENSOR_BOX.width} ${SENSOR_BOX.height}`}
      >
        <defs>
          <linearGradient gradientUnits="userSpaceOnUse" id={ink} x1="0" x2="0" y1={SENSOR_BOX.height} y2="0">
            {(curve()?.stops ?? []).map((stop) => (
              <stop class={SLOTS.stop()} data-level={stop.level} offset={stop.offset} />
            ))}
          </linearGradient>
        </defs>
        <path d={curve()?.path} stroke={`url(#${ink})`} />
      </svg>
      <span class={SLOTS.window()} data-sensor-window="">
        <span class={SLOTS.copy()} />
      </span>
    </>
  );
};

/** When something was on, as marks. By their place: a new report moves them, they are not made again. */
const Marks = (): JSX.Element => {
  const { heights } = useTile("SensorTile.Plot");
  const count = computed(() => heights().length);
  /** Height of the mark at a place, in pixels. */
  const height = (place: number): number => heights()[place] ?? 0;
  return (
    <span class={SLOTS.marks()} data-sensor-marks="">
      {Array.from({ length: count() }, (_, place) => (
        <i
          class={SLOTS.mark()}
          data-on={height(place) > EMPTY_MARK ? "" : undefined}
          style={{ height: `${height(place)}px` }}
        />
      ))}
    </span>
  );
};
