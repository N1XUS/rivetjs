import type { WateringZone } from "@rivetjs/cdk/watering";
import { bindRef, clientEffect } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { styleOf } from "../../utils/given-style.ts";
import { useWatering } from "./context.ts";
import type { WateringZonesState } from "./context.ts";
import { percent } from "./first-picture.ts";
import { piecesOf } from "./pieces.tsx";
import { WateringZonesPump } from "./pump.tsx";
import { SLOTS } from "./slots.ts";
import { WateringZonesZone } from "./zone.tsx";

/** Props of `WateringZones.Timeline`, the grid of all rows. */
export interface WateringZonesTimelineProps extends ElementProps<"div"> {
  /** Zones, Pump and Axis, in this order: they share one grid. @default all of them, Pump when `settings` have one */
  children?: PartChildren<WateringZonesState>;
}

/** One time axis for the zones and the pump. */
export const WateringZonesTimeline = (props: WateringZonesTimelineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onKeyDown", "onPointerDown", "ref", "style"]);
  const { axisRef, first, id, lanes, watering } = useWatering("WateringZones.Timeline");
  return (
    <div
      data-slot="watering-zones-timeline"
      {...rest}
      ref={(element) => {
        bindRef(element, axisRef as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.time, local.class)}
      data-live={first.isLive ? "" : undefined}
      data-watering-time=""
      style={{ ...styleOf(local.style), "--watering-zones-count": watering.zones().length }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) lanes()?.key(event);
      }}
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        lanes()?.press(event);
      }}
    >
      <div aria-hidden="true" class={SLOTS.back()} data-watering-track="">
        <svg>
          <defs>
            <clipPath id={`${id}-done`}>
              <rect data-watering-done="" height="200%" width={percent(first.now)} x="0" y="-50%" />
            </clipPath>
          </defs>
          <g class={SLOTS.rests()} data-watering-rests="">
            {piecesOf(first, undefined)}
          </g>
        </svg>
      </div>
      {local.children === undefined ? (
        <>
          <WateringZonesZones />
          {watering.settings().pump !== undefined ? <WateringZonesPump /> : null}
          <WateringZonesAxis />
        </>
      ) : (
        renderChildren(local.children, watering)
      )}
    </div>
  );
};

/** Props of `WateringZones.Zones`, which has no element of its own. */
export interface WateringZonesZonesProps {
  /** Draws the row of each zone. @default a Zone */
  children?: (zone: () => WateringZone) => Content;
}

/** A lane for each of `zones`. Has no element of its own. */
export const WateringZonesZones = (props: WateringZonesZonesProps): JSX.Element => {
  const { followZone, ids } = useWatering("WateringZones.Zones");
  return (
    <>
      {ids().map((id) => {
        const zone = followZone(id);
        return props.children ? props.children(zone) : <WateringZonesZone zone={zone()} />;
      })}
    </>
  );
};

/** Props of `WateringZones.Axis`, the row of times. */
export type WateringZonesAxisProps = ElementProps<"div">;

/** The times, and the one that is now. Has no children: they move with the axis. */
export const WateringZonesAxis = (props: WateringZonesAxisProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const { evening, first, joinAxis, timeRoom } = useWatering("WateringZones.Axis");
  clientEffect(joinAxis, { when: "interaction" });
  return (
    <div
      aria-hidden="true"
      data-slot="watering-zones-axis"
      {...rest}
      class={composeSlotClassName(SLOTS.axis, local.class)}
      style={{ ...styleOf(local.style), ...timeRoom() }}
    >
      <svg class={SLOTS.hours()}>
        <g data-watering-hours="">
          {first.marks.map(({ x, text }, i) => (
            <text text-anchor={i ? "middle" : "start"} x={x} y="50%">
              {text}
            </text>
          ))}
        </g>
      </svg>
      <span class={SLOTS.rail()}>
        {" "}
        <span
          class={SLOTS.now()}
          data-bad={evening.progress()?.state === "failed" ? "true" : undefined}
          data-watering-now=""
          style={{ transform: `translateX(${percent(first.now)})` }}
        >
          <span data-watering-now-label="" style={{ transform: `translateX(${percent(-first.now)})` }}>
            <span data-watering-clock="">{first.clock}</span>
          </span>
        </span>
      </span>
    </div>
  );
};
