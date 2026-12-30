import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { holdOf } from "./context.ts";
import type { HoldState } from "./context.ts";

/** Props of one action, which is a button or a link. */
export interface HoldItemProps
  extends Omit<PartProps<"button">, "disabled" | "type" | "onClick">, DOMRenderProps<"button", HoldState> {
  /** What the action is called, in one or two words. */
  children?: Content;
  /** Its name in one word, when `children` are more than that: letter keys find it by this. */
  textValue?: string;
  /** The action is a link. It is followed when the finger lets go on it, too. */
  href?: string;
  /** Keeps the action from being chosen; it stays in the list. */
  isDisabled?: boolean;
  /** Called when the finger lets go on the action, and on a press. */
  onAction?: () => void;
}

/** What `HoldMenu` and `HoldFan` tell an action about themselves. */
interface PartOf {
  /** Name of the component, for errors: `HoldMenu`. */
  name: string;
  /** The `data-slot` of the action, for styles. */
  slot: string;
}

/** What only an action of a menu can do. */
interface Dismissing {
  /** The action takes the held element away, which disappears first. */
  isDismissing?: boolean;
}

/** One action. A finger that lets go on it clicks it, so a link works like a button. */
export const HoldItem = (props: HoldItemProps & PartOf & Dismissing): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "href",
    "isDisabled",
    "isDismissing",
    "name",
    "onAction",
    "render",
    "slot",
    "textValue",
  ]);
  const context = holdOf(`${untrack(() => local.name)}.Item`);
  /** Closes the layer and runs the action of the app. */
  const act = (event: MouseEvent): void => {
    // A link that is off is still a link to the browser.
    if (local.isDisabled) return event.preventDefault();
    const item = event.currentTarget as HTMLElement;
    context.hold()?.act(item, () => local.onAction?.(), { isDismissing: local.isDismissing });
  };
  /** The short name, for letter keys and for the word of a fan. */
  const shortName = (): string | undefined => local.textValue;
  /** Says to screen readers that the action is off. */
  const isOff = (): "true" | undefined => (local.isDisabled ? "true" : undefined);
  if (local.render) {
    return local.render(
      {
        "data-slot": local.slot,
        ...rest,
        "data-hold-item": "",
        "data-hold-name": shortName,
        role: "menuitem",
        tabIndex: -1,
        "aria-disabled": isOff,
        onClick: act,
        children: local.children,
      } as never,
      context.state,
    );
  }
  if (untrack(() => local.href) !== undefined) {
    return (
      <a
        data-slot={local.slot}
        {...(rest as JSX.IntrinsicElements["a"])}
        href={local.href}
        data-hold-item=""
        data-hold-name={shortName()}
        role="menuitem"
        tabIndex={-1}
        aria-disabled={isOff()}
        onClick={act}
      >
        {local.children}
      </a>
    );
  }
  return (
    <button
      type="button"
      data-slot={local.slot}
      {...rest}
      data-hold-item=""
      data-hold-name={shortName()}
      role="menuitem"
      tabIndex={-1}
      disabled={local.isDisabled}
      onClick={act}
    >
      {local.children}
    </button>
  );
};
