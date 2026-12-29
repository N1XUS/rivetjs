import type { RulerSliderOptions } from "@rivetjs/cdk/ruler-slider";
import { untrack } from "@rivetjs/reactivity";

import type { RulerFormats } from "./formats.ts";
import type { RulerSliderRootProps } from "./ruler-slider.tsx";

/** What the controller calls when a person moves the ruler. */
type Changes = Pick<RulerSliderOptions, "onChange" | "onChangeEnd">;

/** Connects the controller to the props and formats of the root. Getters keep a live prop live. */
export function createControllerOptions(
  props: Pick<RulerSliderRootProps, "isDisabled" | "isSilent" | "labelEvery">,
  { label, range, spoken, text }: RulerFormats,
  { onChange, onChangeEnd }: Changes,
): RulerSliderOptions {
  const options: RulerSliderOptions = {
    get min() {
      return untrack(range).min;
    },
    get max() {
      return untrack(range).max;
    },
    get step() {
      return untrack(range).step;
    },
    get labelEvery() {
      return untrack(() => props.labelEvery);
    },
    get isDisabled() {
      return untrack(() => props.isDisabled);
    },
    get isSilent() {
      return untrack(() => props.isSilent);
    },
    formatValue: (at) => untrack(() => text(at)),
    formatLabel: (at) => untrack(() => label(at)),
    valueText: (at) => untrack(() => spoken(at)),
    onChange,
    onChangeEnd,
  };
  return options;
}
