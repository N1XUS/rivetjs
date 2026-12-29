import { clamp } from "@rivetjs/cdk/gestures";
import { attachHomeMap } from "@rivetjs/cdk/home-plan";
import type { HomeMapController, HomePlanShape } from "@rivetjs/cdk/home-plan";
import { createWaterScene } from "@rivetjs/cdk/watering";
import type { WaterScene, WaterState } from "@rivetjs/cdk/watering";
import { untrack } from "@rivetjs/reactivity";

import type { Evening, EveningProps } from "./evening.ts";

/** What the map needs, besides the props. */
export interface GardenMapParts {
  /** The plan and what has happened. */
  evening: Evening;
  /** Id of the zone that stands out, if one does. */
  chosen: () => string | undefined;
  /** Called when the ground of a zone was pressed. */
  onPress: (zone: string) => void;
}

/** The garden on a canvas, with water where a valve is open. */
export interface GardenMap {
  /** Draws the garden into an element, and lets go of the one before. */
  show(element: HTMLElement | undefined, home: HomePlanShape | undefined): void;
  /** Stops all pictures and lets go of the canvas. */
  destroy(): void;
}

/** Connects the map and the water of the cdk with the component. */
export function createGardenMap(props: EveningProps, parts: GardenMapParts): GardenMap {
  const { evening, chosen, onPress } = parts;
  let map: HomeMapController | undefined;
  let scene: WaterScene | undefined;
  let attachedTo: HTMLElement | undefined;
  /** Whether the evening is skipped because it rains. */
  const isRain = (): boolean => !!props.skip?.isRain;
  let wasRain = untrack(isRain);

  /** Makes canvas and water for a home. */
  const attach = (element: HTMLElement, home: HomePlanShape): HomeMapController => {
    const water = createWaterScene(home, (zone) => untrack(() => waterOf(zone)));
    scene = water;
    return attachHomeMap(element, {
      plan: home,
      place: "garden",
      step: (delta) => water.step(delta),
      under: (context, look) => water.under(context, look),
      over: (context, look) => water.over(context, look),
      onPress(zone) {
        if (untrack(() => evening.findZone(zone))) onPress(zone);
      },
    });
  };
  /** How a zone looks now: how strong its water is, how wet the ground. */
  const waterOf = (id: string): WaterState | undefined => {
    const zone = evening.findZone(id);
    if (!zone) return undefined;
    const minutes = evening.need(zone);
    const pick = chosen();
    return {
      flow: flowOf(id),
      wet: wetOf(id, minutes),
      isPlanned: minutes > 0 && !props.skip,
      isSelected: pick === id,
      isPale: pick !== undefined && pick !== id,
    };
  };
  /** Weak water when the pressure is low. Without a pump nobody knows it. */
  const flowOf = (id: string): number => {
    const now = evening.progress();
    if (now?.state !== "water" || now.zone !== id) return 0;
    return props.settings.pump ? clamp((evening.pressure() - 0.7) / 1.9, 0.12, 1) : 0.8;
  };
  /** How much of its water a zone has got, 0 to 1. */
  const wetOf = (id: string, minutes: number): number => {
    if (isRain()) return 1;
    if (!minutes) return 0;
    const left = evening.progress()?.left[id] ?? minutes;
    return clamp(1 - left / minutes, 0, 1);
  };

  const garden: GardenMap = {
    show(element, home) {
      if (map && element !== attachedTo) {
        map.destroy();
        map = undefined;
      }
      attachedTo = element;
      if (!element || !home) return;
      map ??= attach(element, home);
      const rains = isRain();
      if (rains !== wasRain) scene?.rain(rains);
      wasRain = rains;
      map.wake();
    },
    destroy: () => map?.destroy(),
  };
  return garden;
}
