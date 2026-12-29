import { AsideRoot, AsideTrigger } from "./aside.tsx";
import type { AsideRootProps } from "./aside.tsx";

/** A panel with details beside the page of an `AppLayout`. */
export const Aside = Object.assign(AsideRoot, { Root: AsideRoot, Trigger: AsideTrigger });

/** Types of the parts, under the names of the parts. */
export type Aside = {
  Props: AsideRootProps;
  RootProps: AsideRootProps;
};

export { AsideRoot, AsideTrigger };
export type { AsideRootProps };
export type { PanelTriggerProps as AsideTriggerProps } from "../app-layout/trigger.tsx";
