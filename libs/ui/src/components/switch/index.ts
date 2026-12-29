// Ported from HeroUI v3.2.6 packages/react/src/components/switch/index.ts (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SwitchContent, SwitchControl, SwitchIcon, SwitchRoot, SwitchThumb } from "./switch.tsx";
import type {
  SwitchContentProps,
  SwitchControlProps,
  SwitchIconProps,
  SwitchRootProps,
  SwitchThumbProps,
} from "./switch.tsx";

/** Turns something on or off, with its words and its help. */
export const Switch = Object.assign(SwitchRoot, {
  Root: SwitchRoot,
  Content: SwitchContent,
  Control: SwitchControl,
  Thumb: SwitchThumb,
  Icon: SwitchIcon,
});

/** The props of all parts by name, such as `Switch["ThumbProps"]`. */
export type Switch = {
  Props: SwitchRootProps;
  RootProps: SwitchRootProps;
  ContentProps: SwitchContentProps;
  ControlProps: SwitchControlProps;
  ThumbProps: SwitchThumbProps;
  IconProps: SwitchIconProps;
};

export { SwitchContent, SwitchControl, SwitchIcon, SwitchRoot, SwitchThumb };

export type {
  SwitchRootProps,
  SwitchRootProps as SwitchProps,
  SwitchContentProps,
  SwitchControlProps,
  SwitchThumbProps,
  SwitchIconProps,
  SwitchFieldRenderProps,
  SwitchButtonRenderProps,
  SwitchFieldRenderProps as SwitchRenderProps,
} from "./switch.tsx";

export { switchVariants } from "../../../styles/src/components/switch/index.ts";

export type { SwitchVariants } from "../../../styles/src/components/switch/index.ts";
