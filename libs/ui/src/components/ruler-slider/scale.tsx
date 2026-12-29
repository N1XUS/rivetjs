import { bigStep } from "@rivetjs/cdk/keys";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { rulerSliderVariants } from "../../../styles/src/components/ruler-slider/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useRuler } from "./context.ts";
import { firstPicture, RulerSliderTape } from "./tape.tsx";

const SLOTS = rulerSliderVariants();

/** Without `children`: the script lays the ruler out again while it moves. Draw on it with `marks` of the root. */
export type RulerSliderScaleProps = Omit<PartProps<"div">, "children">;

/** The ruler and its needle, under a native slider that brings name, keys, forms and screen readers. */
export const RulerSliderScale = (props: RulerSliderScaleProps): JSX.Element => {
  const context = useRuler("RulerSlider.Scale");
  const { attach, range, root, spoken } = context;
  const [local, rest] = splitLive(props, ["class", "onPointerDown", "ref"]);
  const first = firstPicture(context);
  return (
    <div
      data-slot="ruler-slider-scale"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.scale, local.class)}
      data-ruler-scale=""
      onPointerDown={(event) => {
        appFirst(local.onPointerDown, event);
        attach()?.press(event);
      }}
    >
      <div aria-hidden="true" class={SLOTS.window()}>
        <RulerSliderTape first={first} />
      </div>
      <div aria-hidden="true" class={SLOTS.needle()} data-slot="ruler-slider-needle" />
      <input
        type="range"
        aria-label={root["aria-label"]}
        aria-labelledby={root["aria-labelledby"]}
        aria-valuetext={untrack(() => spoken(first.value))}
        class={SLOTS.input()}
        data-ruler-input=""
        data-slot="ruler-slider-input"
        disabled={root.isDisabled}
        min={range().min}
        max={range().max}
        step={range().step}
        name={root.name}
        value={first.value}
        onInput={(event) => attach()?.input(event)}
        onKeyDown={(event) => bigStep(event)}
      />
    </div>
  );
};
