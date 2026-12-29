import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { TextSwapRoot } from "../text-swap/index.ts";
import { useWatering } from "./context.ts";
import type { WateringZonesState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** Props of `WateringZones.Sentence`, the line under the map. */
export interface WateringZonesSentenceProps extends ElementProps<"div"> {
  /** What the line says. What has to be heard is said anyway. @default the sentence */
  children?: PartChildren<WateringZonesState>;
}

/** What happens now, or tonight. */
export const WateringZonesSentence = (props: WateringZonesSentenceProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { isBad, watering } = useWatering("WateringZones.Sentence");
  /** Our own content, unless the app wrote some. */
  const ours = (): Content => (
    <TextSwapRoot animation="status" dir="auto">
      {watering.sentence()}
    </TextSwapRoot>
  );
  return (
    <div
      data-slot="watering-zones-sentence"
      {...rest}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-bad={isBad() ? "true" : undefined}
    >
      {local.children === undefined
        ? ours()
        : renderChildren(local.children, { ...watering, defaultChildren: ours })}
    </div>
  );
};
