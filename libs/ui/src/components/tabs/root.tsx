// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/tabs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Tabs } from "@rivetjs/cdk/tabs";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitLive } from "../../utils/live.tsx";
import { slotsFor, TabsContext } from "./context.ts";
import type { Orientation, TabsContextValue } from "./context.ts";
import type { TabsRootProps } from "./props.ts";
import { stateClass } from "../../utils/state-class.tsx";
import { moveTabs } from "./tabs-motion.ts";

// @rivet-class-resolvers slotsFor

/** Holds which tab is chosen, and connects the tabs with their panels. */
export const TabsRoot = (props: TabsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "align",
    "children",
    "class",
    "indicator",
    "isAnimated",
    "isSwipeable",
    "orientation",
    "variant",
  ]);
  const orientation: Orientation = local.orientation ?? "horizontal";
  const context: TabsContextValue = {
    orientation,
    inTabs: true,
    get align() {
      return local.align;
    },
    get variant() {
      return local.variant;
    },
    get indicator() {
      return local.indicator;
    },
  };
  const cls = stateClass(local, () => slotsFor(local.align, local.variant).base(), [
    "align",
    "class",
    "variant",
  ]);
  /** Whether mark and content move, which they do unless the app says no. */
  const isAnimated = () => local.isAnimated !== false;
  /** Whether a finger can pull the content to the next tab. */
  const isSwipeable = () => local.isSwipeable !== false;
  /** Says in the markup what moves, so that the motion is loaded only for a page that has some. */
  const motionMark = () => {
    if (!isAnimated()) return undefined;
    return isSwipeable() ? "swipe" : "";
  };
  const motion = moveTabs({
    get isDisabled() {
      return !isAnimated();
    },
    get isSwipeable() {
      return isSwipeable();
    },
    indicator: "[data-slot=tabs-indicator]",
  });
  /** A function, as JSX makes its elements at once and the tabs have to be made inside the provider. */
  const content = () => (
    <Tabs
      motion={motion}
      {...rest}
      class={cls}
      data-slot="tabs"
      data-tabs-motion={motionMark()}
      orientation={orientation}
    >
      {local.children as never}
    </Tabs>
  );
  return (
    <Provider token={TabsContext} value={context}>
      {content()}
    </Provider>
  );
};
