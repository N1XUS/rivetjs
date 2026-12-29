import { createContext, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { visuallyHidden } from "@rivetjs/cdk/a11y";

import type { ActionBarVariants } from "../../../styles/src/components/action-bar/index.ts";
import { actionBarVariants } from "../../../styles/src/components/action-bar/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { accessorIfLive, splitLive } from "../../utils/live.tsx";
import { ToolbarRoot } from "../toolbar/index.ts";

/** The way the sections of the bar follow each other: side by side, or one below the other. */
type ActionBarOrientation = "horizontal" | "vertical";

/** What the bar shares with its parts. Empty for parts that stand outside of an `ActionBar`. */
interface ActionBarContext {
  /** Set inside of an `ActionBar`: parts outside of one take only the classes of the app. */
  inActionBar?: true;
  /** The direction of the bar, which its parts follow. */
  orientation?: ActionBarOrientation;
}

/** Connects the bar with the parts inside. */
const ActionBarContext = createContext<ActionBarContext>({});

/** The functions that give the class of each part. */
type ActionBarSlots = ReturnType<typeof actionBarVariants>;

const SLOTS: Partial<Record<ActionBarOrientation, ActionBarSlots>> = {};
/** The classes of all parts for one direction, made once. */
const slotsFor = (orientation: ActionBarOrientation): ActionBarSlots =>
  (SLOTS[orientation] ??= actionBarVariants({ orientation }));

/** The classes for a part, `undefined` outside of an `ActionBar`. */
const slotsOf = (context: ActionBarContext): ActionBarSlots | undefined =>
  context.inActionBar ? slotsFor(context.orientation ?? "horizontal") : undefined;

/** Props of the bar that floats at the bottom of the window. */
interface ActionBarRootProps
  extends Omit<JSX.IntrinsicElements["div"], "children" | "class">, Omit<ActionBarVariants, "orientation"> {
  /**
   * Shows the bar, usually while something is selected: a value, a live prop such as `isOpen={count() > 0}`,
   * or an accessor.
   */
  isOpen: boolean | (() => boolean);
  /** The name of the toolbar for screen readers. @default "Actions" */
  "aria-label"?: string;
  /** Puts the actions on a pill with a background and a shadow. @default true */
  isAttached?: boolean;
  /**
   * Places the sections side by side or one below the other, and picks the arrow keys that move between the
   * actions. Read once.
   * @default "horizontal"
   */
  orientation?: ActionBarOrientation;
  /** What screen readers say when the bar opens. @default "Actions available." */
  announcement?: string;
  /** Added to our classes of the layer that holds the bar in the window, and wins over them. */
  class?: string;
  /** The sections of the bar: `ActionBar.Prefix`, `ActionBar.Content` and `ActionBar.Suffix`. */
  children?: Content;
}

/** A floating toolbar for what can be done with a selection. You decide when it is open and what it says. */
const ActionBarRoot = (props: ActionBarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isOpen",
    "aria-label",
    "isAttached",
    "orientation",
    "announcement",
  ]);
  const announcement = local.announcement ?? "Actions available.";
  const orientation = local.orientation ?? "horizontal";
  const value: ActionBarContext = { inActionBar: true, orientation };
  const wrapperClass = slotsFor(orientation).wrapper();
  const open = accessorIfLive(local, "isOpen");
  /** The bar itself, made inside of the provider so that its parts find the context. */
  const content = () => (
    <div
      class={slotsFor(orientation).base({ class: local.class })}
      data-slot="action-bar"
      data-orientation={orientation}
      data-open={() => {
        // A resumable function: it may only hold what the server can write down, so no class functions.
        let value: unknown = open;
        while (typeof value === "function") value = (value as () => unknown)();
        return value ? "true" : undefined;
      }}
      {...rest}
    >
      <span data-slot="action-bar-announcer" aria-live="polite" aria-atomic="true" style={visuallyHidden}>
        {() => {
          let value: unknown = open;
          while (typeof value === "function") value = (value as () => unknown)();
          return value ? announcement : "";
        }}
      </span>
      <ToolbarRoot
        class={wrapperClass}
        data-slot="action-bar-wrapper"
        aria-label={local["aria-label"] ?? "Actions"}
        isAttached={local.isAttached ?? true}
        orientation={orientation}
      >
        {local.children}
      </ToolbarRoot>
    </div>
  );

  return (
    <Provider token={ActionBarContext} value={value}>
      {content()}
    </Provider>
  );
};

/** Props that all sections share, whatever element they are drawn as. */
interface ActionBarPartProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** What stands in this part, in your order. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** Props of a section that is drawn as a `div`, the default. */
type ActionBarPartDivProps = ActionBarPartProps &
  Omit<JSX.IntrinsicElements["div"], keyof ActionBarPartProps>;
/** Props of the section in front, usually with the number of selected things. */
type ActionBarPrefixProps = ActionBarPartDivProps;
/** Props of the section in the middle, with the actions. */
type ActionBarContentProps = ActionBarPartDivProps;
/** Props of the section at the end, usually with the button that clears the selection. */
type ActionBarSuffixProps = ActionBarPartDivProps;

/** The section in front, usually "3 selected". Screen readers say it again when it changes. */
const ActionBarPrefix = (props: ActionBarPrefixProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ActionBarContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.prefix, local.class)}
      data-slot="action-bar-prefix"
      aria-live="polite"
      aria-atomic="true"
      {...(rest as ActionBarPartDivProps)}
    >
      {local.children}
    </dom.div>
  );
};

/** The section in the middle with the actions, which takes the free space of the bar. */
const ActionBarContent = (props: ActionBarContentProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ActionBarContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.content, local.class)}
      data-slot="action-bar-content"
      {...(rest as ActionBarPartDivProps)}
    >
      {local.children}
    </dom.div>
  );
};

/** The section at the end, usually with the button that clears the selection. */
const ActionBarSuffix = (props: ActionBarSuffixProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const context = useContext(ActionBarContext);
  return (
    <dom.div
      class={composeSlotClassName(slotsOf(context)?.suffix, local.class)}
      data-slot="action-bar-suffix"
      {...(rest as ActionBarPartDivProps)}
    >
      {local.children}
    </dom.div>
  );
};

export { ActionBarRoot, ActionBarPrefix, ActionBarContent, ActionBarSuffix, ActionBarContext };
export type {
  ActionBarRootProps,
  ActionBarPrefixProps,
  ActionBarContentProps,
  ActionBarSuffixProps,
  ActionBarPartDivProps,
  ActionBarOrientation,
};
