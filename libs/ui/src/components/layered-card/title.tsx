import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { isSlot } from "@rivetjs/runtime/slot";

import { layeredCardVariants } from "../../../styles/src/components/layered-card/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useLayer } from "./context.ts";
import type { LayeredCardState } from "./context.ts";
import { LayeredCardArrow, LayeredCardHandle, LayeredCardLabel } from "./title-parts.tsx";

const SLOTS = layeredCardVariants();

/** The levels a heading can have. */
type Level = 1 | 2 | 3 | 4 | 5 | 6;

/** What a Title tells the Trigger in it. */
interface TitleContextValue {
  /** The level of the heading that the Trigger has to bring itself. */
  level: () => Level;
}

/** Stands around the parts of the app in a Title. The words alone need none: there the Title is the heading. */
const TitleContext = createContext<TitleContextValue | undefined>(undefined);

/** Tells whether the app draws the content itself, with a function. */
const isDrawn = (children: unknown): boolean => typeof children === "function" && !isSlot(children);

/** What an app passes to `LayeredCard.Title`: the words, or a row of its own. */
export interface LayeredCardTitleProps extends ElementProps<"h2"> {
  /**
   * The words. The whole title is the button then. A function draws the row itself: a `LayeredCard.Trigger` with the words, and your
   * own buttons beside it.
   */
  children?: PartChildren<LayeredCardState>;
  /** Level of the heading, for the outline of your page. @default 2 */
  level?: Level;
}

/** The heading of the card, with the button that opens and closes it. Stays in sight while the card scrolls. */
export const LayeredCardTitle = (props: LayeredCardTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "level", "ref"]);
  const context = useLayer("LayeredCard.Title");
  const isRow = untrack(() => isDrawn(local.children));
  return isRow ? (
    <div
      data-slot="layered-card-title"
      {...(rest as ElementProps<"div">)}
      ref={local.ref as never}
      class={composeSlotClassName(SLOTS.title, local.class)}
      data-layer-title=""
      data-row=""
    >
      <Provider token={TitleContext} value={{ level: () => local.level ?? 2 }}>
        {renderChildren(local.children, context.state)}
      </Provider>
    </div>
  ) : (
    <h2
      data-slot="layered-card-title"
      aria-level={local.level}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.title, local.class)}
      data-layer-title=""
    >
      <LayeredCardTrigger>{local.children as Content}</LayeredCardTrigger>
    </h2>
  );
};

/** What an app passes to `LayeredCard.Trigger`: the words, or a function that draws the whole button. */
export interface LayeredCardTriggerProps extends Omit<ElementProps<"button">, "type"> {
  /** The words, between a handle and an arrow. A function draws everything in the button. */
  children?: PartChildren<LayeredCardState>;
}

/** The button that opens and closes the card, or brings it back. */
export const LayeredCardTrigger = (props: LayeredCardTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onClick", "ref"]);
  const context = useLayer("LayeredCard.Trigger");
  const row = useContext(TitleContext);
  /** The words between handle and arrow, or what the app draws. */
  const content = (): Content =>
    isDrawn(local.children) ? (
      renderChildren(local.children, context.state)
    ) : (
      <>
        <LayeredCardHandle />
        <LayeredCardLabel>{local.children as Content}</LayeredCardLabel>
        <LayeredCardArrow />
      </>
    );
  /** The button itself, with a heading around it or without. */
  const button = (): Content => (
    <button
      type="button"
      data-slot="layered-card-trigger"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      data-layer-trigger=""
      aria-expanded={context.first === "full"}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) context.toggle();
      }}
    >
      {content()}
    </button>
  );
  return row ? (
    <h2 class={SLOTS.heading()} aria-level={row.level()}>
      {button()}
    </h2>
  ) : (
    <>{button()}</>
  );
};
