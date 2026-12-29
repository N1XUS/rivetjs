// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/tabs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TabPanel as CdkTabPanel } from "@rivetjs/cdk/tabs";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { slotsOf, TabsContext } from "./context.ts";
import type { TabPanelProps, TabSeparatorProps, TabSeparatorSpanProps } from "./props.ts";
import { stateClass } from "../../utils/state-class.tsx";

// @rivet-class-resolvers slotsOf

/** The content of one tab. Write it as a function (`{() => …}`) when it is not the first one to show. */
export const TabPanel = (props: TabPanelProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(TabsContext);
  const cls = stateClass(local, () => slotsOf(context)?.tabPanel());
  return (
    <CdkTabPanel {...(rest as {})} class={cls} data-slot="tabs-panel">
      {local.children as never}
    </CdkTabPanel>
  );
};

/** A thin line between two tabs. Screen readers do not hear it. */
export const TabSeparator = <E extends keyof JSX.IntrinsicElements = "span">(
  props: TabSeparatorProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TabSeparatorSpanProps, ["class"]);
  const context = useContext(TabsContext);
  return (
    <dom.span
      aria-hidden="true"
      class={composeSlotClassName(slotsOf(context)?.separator, local.class)}
      data-slot="tabs-separator"
      {...(rest as {})}
    />
  );
};
