import type { GardenZone } from "@rivetjs/cdk/home-plan";
import type { WateringZone } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { styleOf } from "../../utils/given-style.ts";
import { HOME_MAP, HomeMap, homeMapStyle } from "../home-plan/home-map.tsx";
import { useWatering } from "./context.ts";
import type { WateringZonesState } from "./context.ts";
import { WateringZonesSettings } from "./settings.tsx";
import { SLOTS } from "./slots.ts";

/** Props of `WateringZones.Stage`, the place that map and settings share. */
export interface WateringZonesStageProps extends ElementProps<"div"> {
  /** What takes turns in this place. @default Map, when there is a `plan`, and Settings */
  children?: PartChildren<WateringZonesState>;
}

/** The garden, or the settings in its place. */
export const WateringZonesStage = (props: WateringZonesStageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { home, watering } = useWatering("WateringZones.Stage");
  return (
    <div
      data-slot="watering-zones-stage"
      {...rest}
      class={composeSlotClassName(SLOTS.stage, local.class)}
      data-has-map={home() ? "" : undefined}
      data-open={watering.isOpen() ? "" : undefined}
    >
      {local.children === undefined ? (
        <>
          {untrack(home) ? <WateringZonesMap /> : null}
          <WateringZonesSettings />
        </>
      ) : (
        renderChildren(local.children, watering)
      )}
    </div>
  );
};

/** Props of `WateringZones.Map`, the garden with a button on each zone. */
export interface WateringZonesMapProps extends ElementProps<"div"> {
  /** Draws each zone of the garden in `plan`. @default a MapZone */
  children?: (zone: () => GardenZone) => Content;
}

/** The garden of `plan`. Draws nothing without one. */
export const WateringZonesMap = (props: WateringZonesMapProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { colors, first, home, mapRef, watering } = useWatering("WateringZones.Map");
  if (!untrack(home)) return null as unknown as JSX.Element;
  return (
    <div
      data-slot="watering-zones-map"
      {...rest}
      ref={(element) => {
        bindRef(element, mapRef as never);
        bindRef(element, local.ref as never);
      }}
      class={`${HOME_MAP.root} ${composeSlotClassName(SLOTS.map, local.class)}`}
      inert={watering.isOpen()}
      style={{ aspectRatio: first.aspect, ...styleOf(local.style) }}
    >
      <HomeMap aspect={first.aspect} colors={untrack(colors)} place="garden" plan={untrack(home)!}>
        {(home()?.garden?.zones ?? []).map((zone) =>
          local.children ? local.children(() => zone) : <WateringZonesMapZone zone={zone} />,
        )}
      </HomeMap>
    </div>
  );
};

/** A zone on the map, for a function as children of `WateringZones.MapZone`. */
export interface WateringZonesMapZoneState {
  /** The zone with this id, if there is one. */
  zone: () => WateringZone | undefined;
  /** Its name, or that of the piece of garden. */
  name: () => string;
  /** Minutes it gets tonight, with the season. */
  minutes: () => number;
  /** Those minutes in words, such as "12 min" or "Off". */
  text: () => string;
  /** Whether it gets water right now. */
  isRunning: () => boolean;
  /** It is under a finger, or its settings are open. */
  isChosen: () => boolean;
  /** Opens the settings of this zone. */
  open: () => void;
  /** The name, as without a function. */
  defaultChildren: () => Content;
}

/** Props of `WateringZones.MapZone`: which zone, and what stands on it. */
export interface WateringZonesMapZoneProps extends ElementProps<"button"> {
  /** The piece of the garden it lies on. */
  zone: GardenZone;
  /** What stands on the zone. The spoken name is what is written here, or your `aria-label`. @default the name */
  children?: PartChildren<WateringZonesMapZoneState>;
}

/** The name on the map. A press opens the settings of the zone. */
export const WateringZonesMapZone = (props: WateringZonesMapZoneProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "onClick", "style", "zone"]);
  const { chosen, evening, first, home, settingsView, watering, words } =
    useWatering("WateringZones.MapZone");
  /** The zone of the evening that lies on this piece of garden. */
  const zone = (): WateringZone | undefined => evening.findZone(local.zone.id);
  /** Minutes it gets tonight, 0 when there is no such zone. */
  const minutes = (): number => (zone() ? evening.need(zone()!) : 0);
  /** Name of the zone, or that of the piece of garden. */
  const name = (): string => zone()?.name || local.zone.name;
  /** Opens its settings, if there is such a zone. */
  const open = (): void => {
    if (untrack(zone)) watering.open(untrack(() => local.zone.id));
  };
  const state: WateringZonesMapZoneState = {
    zone,
    name,
    minutes,
    text: () => (minutes() ? watering.formatMinutes(minutes()) : words("off")),
    isRunning: () => evening.progress()?.state === "water" && evening.progress()!.zone === local.zone.id,
    isChosen: () => chosen() === local.zone.id,
    open,
    defaultChildren: () => <>{name()}</>,
  };
  return (
    <button
      type="button"
      data-slot="watering-zones-map-zone"
      {...rest}
      aria-expanded={settingsView.view() === local.zone.id}
      class={`${HOME_MAP.part}${local.class ? ` ${local.class}` : ""}`}
      data-home-map-part={local.zone.id}
      disabled={!zone() || !!local.disabled}
      style={{ ...homeMapStyle(home()!, "garden", first.aspect, local.zone.box), ...styleOf(local.style) }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) open();
      }}
    >
      <span class={HOME_MAP.partName}>
        {local.children === undefined ? name() : renderChildren(local.children, state)}
      </span>
    </button>
  );
};
