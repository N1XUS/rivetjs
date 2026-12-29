import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { climateDialVariants } from "../../../styles/src/components/climate-dial/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { VeilRoot } from "../veil/veil.tsx";
import { useClimate } from "./context.ts";
import type { ClimateMode } from "./context.ts";

const SLOTS = climateDialVariants();

/** Orange while it heats, blue while it cools, green when it is right. */
const COLORS: Record<ClimateMode, readonly string[]> = {
  heat: ["#ff9a3d", "#ff6a2b", "#ffc061"],
  cool: ["#3b9cf6", "#63cdf5", "#5f86ff"],
  hold: ["#4fc38a", "#8fd9a8", "#5cc4b4"],
};

/** Props of `ClimateDial.Light`, the light behind everything. */
export interface ClimateDialLightProps {
  /** Three colors for each light. @default orange, blue and green */
  colors?: Partial<Record<ClimateMode, readonly string[]>>;
  /** Added to the classes of each of the three layers. */
  class?: string;
}

/**
 * Warm light rises while it heats, cool light sinks while it cools, a quiet green when it is right. Leave it out for a plain card.
 * Three layers behind everything, not one element: it takes colors and a class only.
 */
export const ClimateDialLight = (props: ClimateDialLightProps): JSX.Element => {
  const { climate, light } = useClimate("ClimateDial.Light");
  /** Colors of the app for a mode, or ours. */
  const colors = (mode: ClimateMode): readonly string[] => props.colors?.[mode] ?? COLORS[mode];
  return (
    <>
      <VeilRoot
        class={composeSlotClassName(SLOTS.rise, props.class)}
        colors={colors("heat")}
        fade="bottom"
        intensity={light.strength()}
        isActive={climate.mode() === "heat"}
        isInteractive={false}
        speed={0.9}
      />
      <VeilRoot
        class={composeSlotClassName(SLOTS.sink, props.class)}
        colors={colors("cool")}
        fade="bottom"
        intensity={light.strength()}
        isActive={climate.mode() === "cool"}
        isInteractive={false}
        speed={0.75}
      />
      <VeilRoot
        class={composeSlotClassName(SLOTS.rise, props.class)}
        colors={colors("hold")}
        fade="bottom"
        intensity={0.62}
        isActive={climate.mode() === "hold"}
        isInteractive={false}
        isPaused={light.speed() === 0}
        speed={light.speed() || 0.05}
      />
    </>
  );
};
