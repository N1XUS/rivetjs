import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { lightPadVariants } from "../../../styles/src/components/light-pad/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { CellSliderRoot } from "../cell-slider/cell-slider.tsx";
import type { CellSliderRootProps } from "../cell-slider/cell-slider.tsx";
import { usePadContext } from "./context.ts";

const SLOTS = lightPadVariants();
const PERCENT: Intl.NumberFormatOptions = { style: "percent" };

/** Props of the slider that belong to the pad, so an app cannot set them. */
type OwnedByPad = "class" | "defaultValue" | "maxValue" | "minValue" | "onChange" | "onChangeEnd" | "value";

/** Props of the slider: those of a [CellSlider](/components/cell-slider/) with its children, except the value. */
export interface LightPadBrightnessProps extends Omit<CellSliderRootProps, OwnedByPad> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Makes the lamp brighter or darker. Not there for a light without `brightness`. */
export const LightPadBrightness = (props: LightPadBrightnessProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "isDisabled"]);
  const { labels, state } = usePadContext("LightPad.Brightness");
  return (
    <>
      {state.light().brightness === undefined ? null : (
        <CellSliderRoot
          formatOptions={PERCENT}
          label={labels().brightness}
          step={0.01}
          {...rest}
          class={composeSlotClassName(SLOTS.brightness, local.class)}
          isDisabled={state.isDisabled() || !!local.isDisabled}
          maxValue={1}
          minValue={0}
          value={state.light().brightness}
          onChange={(brightness) => state.put({ ...untrack(state.light), brightness: brightness as number })}
          onChangeEnd={() => state.end()}
        />
      )}
    </>
  );
};
