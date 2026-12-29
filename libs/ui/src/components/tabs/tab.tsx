// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/tabs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SelectionIndicator, SelectionIndicatorContext } from "@rivetjs/cdk/selection-indicator";
import { Tab as CdkTab } from "@rivetjs/cdk/tabs";
import type { TabRenderProps } from "@rivetjs/cdk/tabs";
import { signal, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot, renderSlot } from "@rivetjs/runtime/slot";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { OwnMarkContext, slotsOf, TabsContext } from "./context.ts";
import type { OwnMark } from "./context.ts";
import type { TabIndicatorProps, TabProps } from "./props.ts";
import { stateClass } from "../../utils/state-class.tsx";

// @rivet-class-resolvers slotsOf

/** One tab. It brings the mark that shows it is chosen, unless one of yours stands inside. */
export const Tab = (props: TabProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "indicator"]);
  const context = useContext(TabsContext);
  const cls = stateClass(local, () => slotsOf(context)?.tab());
  const children = local.children;
  const hasMark = (local.indicator ?? context.indicator) !== false;
  if (!hasMark) {
    return (
      <CdkTab {...(rest as {})} class={cls} data-slot="tabs-tab">
        {children as never}
      </CdkTab>
    );
  }

  const own: OwnMark = { explicit: false, late: null };
  if (typeof children !== "function" || isSlot(children)) {
    return (
      <CdkTab {...(rest as {})} class={cls} data-slot="tabs-tab">
        <Provider token={OwnMarkContext} value={own}>
          <TabBody children={children} />
        </Provider>
      </CdkTab>
    );
  }
  /** A function of the app stays one: it gets the state of the tab. */
  const body = (state: TabRenderProps) => {
    own.explicit = false;
    return (
      <Provider token={OwnMarkContext} value={own}>
        <TabBody children={children} values={state} />
      </Provider>
    );
  };
  return (
    <CdkTab {...(rest as {})} class={cls} data-slot="tabs-tab">
      {body as never}
    </CdkTab>
  );
};

/** Props of what stands in a tab that brings a mark. */
interface TabBodyProps {
  /** The words of the tab, or a function that makes them. */
  children: unknown;
  /** The state of the tab, for a function. */
  values?: TabRenderProps;
}

/** The words of a tab and the mark after them. */
const TabBody = (props: TabBodyProps): JSX.Element => {
  const context = useContext(TabsContext);
  const own = useContext(OwnMarkContext)!;
  const selected = useContext(SelectionIndicatorContext).isSelected;
  /** The words, which go on following the signals they read. */
  const words = (): Content =>
    renderSlot(props.children as Content | ((state?: TabRenderProps) => Content), props.values) as Content;
  /** Our mark, unless the words have brought one. It hides when one of the app comes later: there are never two. */
  const mark = (): JSX.Element | null => {
    if (own.explicit) return null;
    const late = (own.late = signal(false));
    /** Whether the mark is seen. */
    const isSelected = () => !late() && (typeof selected === "function" ? selected() : !!selected);
    return (
      <SelectionIndicator
        class={slotsOf(context)?.tabIndicator()}
        data-slot="tabs-indicator"
        isSelected={isSelected}
      />
    );
  };
  // The words first: a mark of the app among them has to be there before ours is decided.
  return (
    <>
      {words}
      {mark}
    </>
  );
};

/** The mark of the chosen tab, for a place or a look of your own. It stands inside a `Tabs.Tab`. */
export const TabIndicator = (props: TabIndicatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const context = useContext(TabsContext);
  const own = useContext(OwnMarkContext);
  if (own) {
    own.explicit = true;
    own.late?.set(true);
  }
  return (
    <SelectionIndicator
      class={composeSlotClassName(slotsOf(context)?.tabIndicator, local.class)}
      data-slot="tabs-indicator"
      {...(rest as {})}
    />
  );
};
