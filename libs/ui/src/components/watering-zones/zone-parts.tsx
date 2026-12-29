import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useWatering, useZone } from "./context.ts";
import type { WateringZonesZoneState } from "./context.ts";
import { percent } from "./first-picture.ts";
import type { FirstPicture } from "./first-picture.ts";
import { piecesOf } from "./pieces.tsx";
import { SLOTS } from "./slots.ts";

/** Width of a usual lane in pixels. The page does not know the real one yet. */
const USUAL_WIDTH = 260;
/** A piece narrower than this, in pixels, has no room for the handle at its end. */
const GRIP_ROOM = 12;

/** Props of `WateringZones.ZoneName`, the first column of a row. */
export interface WateringZonesZoneNameProps extends ElementProps<"span"> {
  /** What stands before the lane. @default its `name` */
  children?: PartChildren<WateringZonesZoneState>;
}

/** The name of the zone, before its lane. */
export const WateringZonesZoneName = (props: WateringZonesZoneNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const zone = useZone("WateringZones.ZoneName");
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => <>{zone.zone().name}</>;
  return (
    <span
      data-slot="watering-zones-zone-name"
      dir="auto"
      {...rest}
      class={composeSlotClassName(SLOTS.name, local.class)}
    >
      {local.children === undefined
        ? zone.zone().name
        : renderChildren(local.children, { ...zone, defaultChildren: ours })}
    </span>
  );
};

/** Props of `WateringZones.ZoneLane`, the middle column of a row. */
export type WateringZonesZoneLaneProps = ElementProps<"span">;

/** The water of the zone on the axis. Has no children: the lines in it are moved by the finger. */
export const WateringZonesZoneLane = (props: WateringZonesZoneLaneProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { first, id, ids } = useWatering("WateringZones.ZoneLane");
  const { zone } = useZone("WateringZones.ZoneLane");
  const zoneId = untrack(zone).id;
  const index = untrack(ids).indexOf(zoneId);
  const pieces = `${id}-${index}`;
  const grip = gripOf(first, zoneId);
  return (
    <span
      aria-hidden="true"
      data-slot="watering-zones-zone-lane"
      {...rest}
      class={composeSlotClassName(SLOTS.lane, local.class)}
    >
      <svg>
        <g class={SLOTS.outline()}>
          <g data-watering-pieces="" id={pieces}>
            {piecesOf(first, zoneId)}
          </g>
        </g>
        <svg>
          <g class={SLOTS.fill()} style={{ transitionDelay: `${index * 34}ms` }}>
            <use class={SLOTS.planned()} href={`#${pieces}`} />
            <use class={SLOTS.done()} clip-path={`url(#${id}-done)`} href={`#${pieces}`} />
          </g>
        </svg>
        <rect
          class={SLOTS.grip()}
          data-away={grip.isShown ? undefined : ""}
          data-watering-grip=""
          height="68%"
          width="2.5"
          x={grip.x}
          y="16%"
        />
      </svg>
    </span>
  );
};

/** The handle at the end of a lane, as the page shows it first. */
interface Grip {
  /** Whether the last piece is wide enough for it. */
  isShown: boolean;
  /** Its place on the axis, in percent. */
  x: string;
}

/** Where the handle of a lane is at first, and whether the last piece is wide enough for it. */
const gripOf = ({ pieces, span }: FirstPicture, zone: string): Grip => {
  const last = pieces.findLast((piece) => piece.zone === zone);
  const width = last ? ((last.to - last.from) / span) * USUAL_WIDTH : 0;
  return { isShown: width >= GRIP_ROOM, x: percent((last?.to ?? 0) / span) };
};

/** Props of `WateringZones.ZoneValue`, the last column of a row. */
export interface WateringZonesZoneValueProps extends ElementProps<"span"> {
  /** What stands after the lane. @default its minutes, or "Off" */
  children?: PartChildren<WateringZonesZoneState>;
}

/** At the end of the lane. Never narrower than "Off", so the axis stays when a zone is switched off. */
export const WateringZonesZoneValue = (props: WateringZonesZoneValueProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { words } = useWatering("WateringZones.ZoneValue");
  const zone = useZone("WateringZones.ZoneValue");
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => <>{zone.minutes() || words("off")}</>;
  return (
    <span
      data-slot="watering-zones-zone-value"
      {...rest}
      class={composeSlotClassName(SLOTS.value, local.class)}
    >
      <span aria-hidden="true" data-watering-value-room="">
        {words("off")}
      </span>
      <span data-watering-value="">
        {local.children === undefined
          ? zone.minutes() || words("off")
          : renderChildren(local.children, { ...zone, defaultChildren: ours })}
      </span>
    </span>
  );
};
