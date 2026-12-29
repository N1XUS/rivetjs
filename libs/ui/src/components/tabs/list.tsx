// Ported from HeroUI v3.2.6 packages/react/src/components/tabs/tabs.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { TabList as CdkTabList } from "@rivetjs/cdk/tabs";
import { Icon } from "@rivetjs/kit/icon";
import { useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { renderSlot } from "@rivetjs/runtime/slot";
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ScrollShadow } from "../scroll-shadow/index.ts";
import { ListBoxContext, slotsOf, TabsContext } from "./context.ts";
import type { ListBoxProps } from "./context.ts";
import type { TabListContainerDivProps, TabListContainerProps, TabListProps } from "./props.ts";
import { scrollStrip } from "./scroll-strip.ts";
import { stateClass } from "../../utils/state-class.tsx";

// @rivet-class-resolvers slotsOf

/**
 * Class, attributes and element for the box that `Tabs.List` draws around itself. It draws nothing of its own. The list is made at once,
 * as `Tabs` looks for the first tab while everything is made.
 */
export const TabListContainer = <E extends keyof JSX.IntrinsicElements = "div">(
  props: TabListContainerProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as TabListContainerDivProps, ["children"]);
  return (
    <Provider token={ListBoxContext} value={rest as ListBoxProps}>
      {renderSlot(local.children) as never}
    </Provider>
  );
};

/** The box of a list that stands in no `Tabs.ListContainer`. */
const PLAIN_BOX: ListBoxProps = {};

/** The strip of tabs, in a box that scrolls it and has a button at each end while something is hidden there. */
export const TabList = <T extends object>(props: TabListProps<T>): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "container"]);
  const context = useContext(TabsContext);
  const box = useContext(ListBoxContext) ?? (local.container === false ? null : PLAIN_BOX);
  const cls = stateClass(local, () => slotsOf(context)?.tabList());
  if (!box) {
    return (
      <CdkTabList {...(rest as {})} class={cls} data-slot="tabs-list">
        {local.children as never}
      </CdkTabList>
    );
  }

  const isVertical = context.orientation === "vertical";
  const { class: ofApp, render, ...boxProps } = box;
  const slots = slotsOf(context);
  const boxClass = composeSlotClassName(slots?.tabListContainer, ofApp);
  const scrollerClass = composeSlotClassName(slots?.scroller);
  const backClass = composeSlotClassName(slots?.scrollPrev);
  const onClass = composeSlotClassName(slots?.scrollNext);
  return (
    <CdkTabList
      {...(rest as {})}
      class={cls}
      data-slot="tabs-list"
      render={(listProps: Record<string, any>) => (
        <dom.div
          class={boxClass}
          data-slot="tabs-list-container"
          render={render as never}
          {...(boxProps as {})}
        >
          {/* `offset`: with less than that hidden, only the padding of the last tab is, and an arrow would stand on its words. */}
          <ScrollShadow
            hideScrollBar
            class={scrollerClass}
            orientation={isVertical ? "vertical" : "horizontal"}
            offset={12}
            size={64}
          >
            <div {...listProps} />
          </ScrollShadow>

          <button
            aria-label={isVertical ? "Scroll tabs up" : "Scroll tabs left"}
            class={backClass}
            tabIndex={-1}
            type="button"
            onClick={(event: MouseEvent) => scrollStrip(event.currentTarget as HTMLElement, -1, isVertical)}
          >
            {isVertical ? <Icon icon={ChevronUp} size={16} /> : <Icon icon={ChevronLeft} size={16} />}
          </button>

          <button
            aria-label={isVertical ? "Scroll tabs down" : "Scroll tabs right"}
            class={onClass}
            tabIndex={-1}
            type="button"
            onClick={(event: MouseEvent) => scrollStrip(event.currentTarget as HTMLElement, 1, isVertical)}
          >
            {isVertical ? <Icon icon={ChevronDown} size={16} /> : <Icon icon={ChevronRight} size={16} />}
          </button>
        </dom.div>
      )}
    >
      {local.children as never}
    </CdkTabList>
  );
};
