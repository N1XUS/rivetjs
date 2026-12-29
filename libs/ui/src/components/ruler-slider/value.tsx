import { rulerIndex, rulerValue } from "@rivetjs/cdk/ruler-slider";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useRuler } from "./context.ts";

const SLOTS = rulerSliderVariants();

/** What an app can pass to the line of the number. */
export interface RulerSliderValueProps extends PartProps<"div"> {
  /** What stands in the line of the number. It keeps its middle while the number gets longer. @default the number and the unit */
  children?: Content;
}

/** The line of the number. For the eye only: the slider says the value itself. */
export const RulerSliderValue = (props: RulerSliderValueProps): JSX.Element => {
  const { root } = useRuler("RulerSlider.Value");
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <div
      aria-hidden="true"
      data-slot="ruler-slider-value"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.value, local.class)}
      data-ruler-value=""
    >
      {local.children ?? (
        <>
          <RulerSliderNumber />
          {root.unit ? <RulerSliderUnit /> : null}
        </>
      )}
    </div>
  );
};

/** Without `children`: its digits are turned by the script. `formatValue` says what it shows. */
export type RulerSliderNumberProps = Omit<PartProps<"span">, "children">;

/** The number, geared to the ruler. After the first picture the controller writes it. */
export const RulerSliderNumber = (props: RulerSliderNumberProps): JSX.Element => {
  const { range, text, value } = useRuler("RulerSlider.Number");
  const [local, rest] = splitLive(props, ["class", "ref"]);
  return (
    <span
      data-slot="ruler-slider-number"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.number, local.class)}
      data-ruler-number=""
    >
      {untrack(() => text(rulerValue(rulerIndex(value(), range()), range())))}
    </span>
  );
};

/** What an app can pass to the unit beside the number. */
export interface RulerSliderUnitProps extends PartProps<"span"> {
  /** Another text or an icon. @default `unit` of the root */
  children?: Content;
}

/** The unit beside the number. */
export const RulerSliderUnit = (props: RulerSliderUnitProps): JSX.Element => {
  const { root } = useRuler("RulerSlider.Unit");
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  return (
    <span
      data-slot="ruler-slider-unit"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.unit, local.class)}
    >
      {local.children ?? root.unit}
    </span>
  );
};
