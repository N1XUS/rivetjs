import { knobTransform, PRESSURE_VIEW, pressureLimits } from "@rivetjs/cdk/watering";
import { clientEffect } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useWatering } from "./context.ts";
import type { WateringZonesState } from "./context.ts";
import { percent } from "./first-picture.ts";
import type { FirstPicture, FirstPump } from "./first-picture.ts";
import { SLOTS } from "./slots.ts";

const LINES = ["goAt", "stopAt"] as const;
const VIEW_BOX = `0 0 ${PRESSURE_VIEW.width} ${PRESSURE_VIEW.height}`;

/** Props of `WateringZones.Pump`, the row of the pressure. */
export interface WateringZonesPumpProps extends ElementProps<"div"> {
  /** What stands before the line of pressure. @default PumpName */
  children?: PartChildren<WateringZonesState>;
}

/** The pressure tonight, and the two lines at which the pump stops and goes on. Draws nothing without a `pump`. */
export const WateringZonesPump = (props: WateringZonesPumpProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { evening, first, firstPump, id, joinAxis, watering } = useWatering("WateringZones.Pump");
  const pump = firstPump();
  clientEffect(joinAxis, { when: "interaction" });
  if (!pump) return null as unknown as JSX.Element;
  /** Whether the pressure did not come back. */
  const isFailed = (): "true" | undefined => (evening.progress()?.state === "failed" ? "true" : undefined);
  return (
    <div data-slot="watering-zones-pump" {...rest} class={composeSlotClassName(SLOTS.pump, local.class)}>
      {local.children === undefined ? <WateringZonesPumpName /> : renderChildren(local.children, watering)}
      <span class={SLOTS.pressure()} data-bad={isFailed()}>
        <PressurePicture first={first} id={id} pump={pump} />
        <span aria-hidden="true" class={SLOTS.rail()}>
          <span
            class={SLOTS.dot()}
            data-bad={isFailed()}
            data-watering-dot=""
            style={{ transform: pump.dot }}
          />
        </span>
      </span>
      <PumpHandles pump={pump} />
    </div>
  );
};

/** The line of pressure: pale what comes, strong what was, and marked where it did not come back. */
const PressurePicture = (props: {
  /** What the page shows before any code runs. */
  first: FirstPicture;
  /** Begins the ids of the pieces that point at each other. */
  id: string;
  /** The line of pressure as it is shown first. */
  pump: FirstPump;
}): JSX.Element => {
  const { first, id, pump } = props;
  const [high, low] = [percent(pump.high / 100), percent(pump.low / 100)];
  return (
    <svg aria-hidden="true">
      <defs>
        <clipPath id={`${id}-past`}>
          <rect
            data-until-lost=""
            data-watering-done=""
            height="200%"
            width={percent(first.until)}
            x="0"
            y="-50%"
          />
        </clipPath>
        <clipPath id={`${id}-lost`}>
          <rect
            data-watering-lost=""
            height="200%"
            width={percent(first.now - first.until)}
            x={percent(first.until)}
            y="-50%"
          />
        </clipPath>
      </defs>
      <rect
        class={SLOTS.band()}
        data-watering-band=""
        height={percent((pump.low - pump.high) / 100)}
        width="100%"
        x="0"
        y={high}
      />
      <line class={SLOTS.limit()} data-watering-line="goAt" x1="0" x2="100%" y1={high} y2={high} />
      <line class={SLOTS.limit()} data-watering-line="stopAt" x1="0" x2="100%" y1={low} y2={low} />
      <svg preserveAspectRatio="none" viewBox={VIEW_BOX}>
        <defs>
          <path class={SLOTS.curve()} d={pump.path} data-watering-curve="" id={`${id}-curve`} />
        </defs>
        <use class={SLOTS.coming()} href={`#${id}-curve`} />
      </svg>
      <g clip-path={`url(#${id}-past)`}>
        <svg preserveAspectRatio="none" viewBox={VIEW_BOX}>
          <use class={SLOTS.past()} href={`#${id}-curve`} />
        </svg>
      </g>
      <g clip-path={`url(#${id}-lost)`}>
        <svg preserveAspectRatio="none" viewBox={VIEW_BOX}>
          <use class={SLOTS.lost()} href={`#${id}-curve`} />
        </svg>
      </g>
    </svg>
  );
};

/** A handle on each of the two lines, which a finger or the arrow keys move. */
const PumpHandles = (props: {
  /** Where both handles stand at first. */
  pump: FirstPump;
}): JSX.Element => {
  const { formats, line, watering, words } = useWatering("WateringZones.Pump");
  const { pump } = props;
  /** How far one of the two lines can be moved. */
  const limits = (name: "goAt" | "stopAt") => pressureLimits(watering.settings().pump ?? {})[name];
  return (
    <span class={SLOTS.knobs()} data-watering-knobs="">
      {LINES.map((name) => (
        <span
          role="slider"
          aria-label={words(name)}
          aria-valuemax={limits(name)[1]}
          aria-valuemin={limits(name)[0]}
          aria-valuenow={watering.settings().pump?.[name]}
          aria-valuetext={formats.pressure(watering.settings().pump?.[name] ?? 0)}
          aria-orientation="vertical"
          class={SLOTS.knob()}
          data-held={line() === name ? "" : undefined}
          data-watering-knob={name}
          style={{ transform: knobTransform(pump.knobs[name]) }}
          tabIndex={0}
        >
          {formats.shortPressure(watering.settings().pump?.[name] ?? 0)}
        </span>
      ))}
    </span>
  );
};

/** Props of `WateringZones.PumpName`, the first column of that row. */
export interface WateringZonesPumpNameProps extends ElementProps<"span"> {
  /** What stands before the line. @default "Pump" and its pressure now */
  children?: PartChildren<WateringZonesState>;
}

/** The name of the row, with the pressure that the pump has now. */
export const WateringZonesPumpName = (props: WateringZonesPumpNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { evening, watering, words } = useWatering("WateringZones.PumpName");
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => (
    <>
      {words("pump")}
      <small>{watering.formatPressure(evening.pressure())}</small>
    </>
  );
  return (
    <span
      data-slot="watering-zones-pump-name"
      dir="auto"
      {...rest}
      class={composeSlotClassName(SLOTS.pumpName, local.class)}
    >
      {local.children === undefined
        ? ours()
        : renderChildren(local.children, { ...watering, defaultChildren: ours })}
    </span>
  );
};
