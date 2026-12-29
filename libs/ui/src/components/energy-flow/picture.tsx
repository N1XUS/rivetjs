import { ENERGY_STREAMS, energyRibbons } from "@rivetjs/cdk/energy-flow";
import type { EnergyPlace } from "@rivetjs/cdk/energy-flow";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { energyFlowVariants } from "../../../styles/src/components/energy-flow/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { useEnergy } from "./context.ts";
import { EnergyFlowPlace } from "./place.tsx";

const SLOTS = energyFlowVariants();

/** Props of `EnergyFlow.Picture`, the streams with their places. */
export interface EnergyFlowPictureProps extends ElementProps<"div"> {
  /** One place: usually a `Place`. @default Place */
  children?: (place: () => EnergyPlace) => Content;
}

/** Whether a line is seen: a width of zero still draws the round ends. */
const seenIf = (width: number): "visible" | "hidden" => (width ? "visible" : "hidden");

/** The streams, and the places they go between. */
export const EnergyFlowPicture = (props: EnergyFlowPictureProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "style"]);
  const { layout, view } = useEnergy("EnergyFlow.Picture");
  // From here on the cdk writes the streams.
  const first = untrack(() => energyRibbons(view().flows, layout()));
  return (
    <div
      data-slot="energy-flow-picture"
      {...rest}
      class={composeSlotClassName(SLOTS.picture, local.class)}
      style={{ ...styleOf(local.style), aspectRatio: `${layout().width} / ${layout().height}` }}
    >
      <svg aria-hidden="true" class={SLOTS.streams()} viewBox={`0 0 ${layout().width} ${layout().height}`}>
        {ENERGY_STREAMS.map((name) => (
          <g class={SLOTS.stream()} data-energy-stream={name}>
            <path
              class={SLOTS.ribbon()}
              d={first[name].path}
              stroke-width={first[name].width}
              style={{ visibility: seenIf(first[name].width) }}
            />
            <path
              class={SLOTS.dots()}
              d={first[name].path}
              stroke-width={first[name].dots}
              style={{ visibility: seenIf(first[name].dots) }}
            />
          </g>
        ))}
      </svg>
      <For each={Object.keys(layout().places) as EnergyPlace[]} by={(place) => place}>
        {(place) => (local.children ? local.children(place) : <EnergyFlowPlace place={place()} />)}
      </For>
    </div>
  );
};
