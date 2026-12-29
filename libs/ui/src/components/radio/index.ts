// Ported from HeroUI v3.2.6 packages/react/src/components/radio/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { RadioContent, RadioControl, RadioIndicator, RadioRoot } from "./radio.tsx";
import type { RadioContentProps, RadioControlProps, RadioIndicatorProps, RadioRootProps } from "./radio.tsx";

/** One choice out of several: a circle with its words. It stands in a `RadioGroup`. */
export const Radio = Object.assign(RadioRoot, {
  Root: RadioRoot,
  Content: RadioContent,
  Control: RadioControl,
  Indicator: RadioIndicator,
});

/** The props of all parts by name, such as `Radio["ControlProps"]`. */
export type Radio = {
  Props: RadioRootProps;
  RootProps: RadioRootProps;
  ContentProps: RadioContentProps;
  ControlProps: RadioControlProps;
  IndicatorProps: RadioIndicatorProps;
};

export { RadioContent, RadioControl, RadioIndicator, RadioRoot };

export type {
  RadioRootProps,
  RadioRootProps as RadioProps,
  RadioContentProps,
  RadioControlProps,
  RadioIndicatorProps,
  RadioFieldRenderProps,
  RadioButtonRenderProps,
} from "./radio.tsx";

export { radioVariants } from "../../../styles/src/components/radio/index.ts";

export type { RadioVariants } from "../../../styles/src/components/radio/index.ts";
