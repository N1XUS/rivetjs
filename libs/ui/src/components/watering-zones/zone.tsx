import { clamp, controlIn, targetOf } from "@rivetjs/cdk/gestures";
import type { WateringZone } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { styleOf } from "../../utils/given-style.ts";
import { useWatering, ZoneContext } from "./context.ts";
import type { WateringZonesZoneState } from "./context.ts";
import { SLOTS } from "./slots.ts";
import { WateringZonesZoneLane, WateringZonesZoneName, WateringZonesZoneValue } from "./zone-parts.tsx";

/** Props of `WateringZones.Zone`: which zone, and what stands in its row. */
export interface WateringZonesZoneProps extends ElementProps<"div"> {
  /** The zone that this row shows and changes. */
  zone: WateringZone;
  /** ZoneName, ZoneLane and ZoneValue: one for each column. @default all three */
  children?: PartChildren<WateringZonesZoneState>;
  /**
   * Buttons of yours after the value. They stand beside the slider, so a screen reader finds them. A function gets the zone; a component
   * that calls `useWateringZone` has to come from a function.
   */
  actions?: PartChildren<WateringZonesZoneState>;
}

/** Pulled sideways for minutes, pressed for its settings. */
export const WateringZonesZone = (props: WateringZonesZoneProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["actions", "children", "class", "onClick", "style", "zone"]);
  const { chosen, evening, ids, joinAxis, most, settingsView, watering, words } =
    useWatering("WateringZones.Zone");
  /** Its row in the grid, counted from 1. */
  const row = (): number => ids().indexOf(local.zone.id) + 1;
  const state: WateringZonesZoneState = {
    zone: () => local.zone,
    minutes: () => evening.need(local.zone),
    text: () => (state.minutes() ? watering.formatMinutes(state.minutes()) : words("off")),
    isRunning: () => evening.progress()?.state === "water" && evening.progress()!.zone === local.zone.id,
    isChosen: () => chosen() === local.zone.id,
    isLocked: watering.isLocked,
    open: () => watering.open(untrack(() => local.zone.id)),
    setMinutes(minutes) {
      if (untrack(watering.isLocked)) return;
      const id = untrack(() => local.zone.id);
      watering.change(id, { minutes: clamp(Math.round(minutes), 0, untrack(most)) });
    },
    defaultChildren: () => (
      <>
        <WateringZonesZoneName />
        <WateringZonesZoneLane />
        <WateringZonesZoneValue />
      </>
    ),
  };
  clientEffect(joinAxis, { when: "interaction" });
  return (
    <>
      <div
        role="slider"
        aria-label={words("minutes")(local.zone.name)}
        data-slot="watering-zones-zone"
        {...rest}
        aria-disabled={watering.isLocked() ? "true" : undefined}
        aria-valuemax={most()}
        aria-valuemin={0}
        aria-valuenow={local.zone.minutes}
        aria-valuetext={state.text()}
        class={composeSlotClassName(SLOTS.row, local.class)}
        data-dim={chosen() !== undefined && !state.isChosen() ? "" : undefined}
        data-watering-row={local.zone.id}
        style={{ ...styleOf(local.style), "--watering-zones-row": row() }}
        tabIndex={0}
        onClick={(event) => {
          if (!appFirst(local.onClick, event) || controlIn(targetOf(event), event.currentTarget)) return;
          settingsView.flip(untrack(() => local.zone.id));
        }}
      >
        <Provider token={ZoneContext} value={state}>
          {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
        </Provider>
      </div>
      {untrack(() => local.actions) === undefined ? null : (
        <span
          class={SLOTS.zoneActions()}
          data-slot="watering-zones-zone-actions"
          style={{ "--watering-zones-row": row() }}
        >
          <Provider token={ZoneContext} value={state}>
            {renderChildren(local.actions, state)}
          </Provider>
        </span>
      )}
    </>
  );
};
