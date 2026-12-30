import { untrack } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { holdOf } from "./context.ts";
import type { HoldContextValue, HoldState, SlotClass } from "./context.ts";
import { holdEvents } from "./hold-events.ts";
import type { ButtonClick } from "./hold-events.ts";

/** Props of a trigger that is one button, or what `render` makes of it. */
export interface HoldTriggerProps
  extends Omit<PartProps<"button">, "disabled" | "type" | "onClick">, DOMRenderProps<"button", HoldState> {
  /**
   * What a short press does, for example open the photo. Without it a short press opens the actions too; with it, keyboards reach
   * them with the context menu key or Shift + F10.
   */
  onClick?: (event: ButtonClick) => void;
}

/**
 * Makes the button that is held: `holdTrigger("HoldMenu", "hold-menu-trigger", SLOTS.trigger)`. A short press
 * opens too, unless the app has another use for it.
 */
export const holdTrigger =
  (name: string, dataSlot: string, slot: SlotClass) =>
  (props: HoldTriggerProps): JSX.Element => {
    const [local, rest] = splitLive(props, [
      "children",
      "class",
      "id",
      "onClick",
      "onContextMenu",
      "onKeyDown",
      "onPointerDown",
      "ref",
      "render",
    ]);
    const context = holdOf(`${name}.Trigger`);
    const events = holdEvents(context, local);
    /** Leaves a short press to the app, or to a link, or opens the actions. */
    const click = (event: ButtonClick): void => {
      if (local.onClick) local.onClick(event);
      else if (!untrack(context.trigger)?.matches("a[href]")) context.hold()?.click(event);
    };
    /** The id of the app, or ours: the menu is named by it. */
    const id = (): string => local.id ?? context.id;
    /** Says to screen readers whether the actions are open. */
    const isExpanded = (): "true" | "false" => (context.state.isOpen() ? "true" : "false");
    if (local.render) {
      return local.render(
        {
          "data-slot": dataSlot,
          ...rest,
          class: composeSlotClassName(slot, local.class),
          ref: holder(context, local.ref),
          id,
          "data-hold-trigger": "",
          "data-cm": "",
          "aria-haspopup": "menu",
          "aria-expanded": isExpanded,
          onPointerDown: events.press,
          onContextMenu: events.menu,
          onKeyDown: events.key,
          onClick: click,
          children: local.children,
        } as never,
        context.state,
      );
    }
    return (
      <button
        type="button"
        data-slot={dataSlot}
        {...rest}
        class={composeSlotClassName(slot, local.class)}
        ref={holder(context, local.ref)}
        id={id()}
        data-hold-trigger=""
        data-cm=""
        aria-haspopup="menu"
        aria-expanded={isExpanded()}
        onPointerDown={(event) => events.press(event)}
        onContextMenu={(event) => events.menu(event)}
        onKeyDown={(event) => events.key(event)}
        onClick={click}
      >
        {local.children}
      </button>
    );
  };

/** Props of a trigger that is more than one button. */
export interface HoldAreaProps extends PartProps<"div"> {
  /** Anything, also links, buttons and fields. */
  children?: Content;
}

/** Makes the element with controls of its own that can be held: `holdArea("HoldMenu", "hold-menu-area", SLOTS.area)`. */
export const holdArea =
  (name: string, dataSlot: string, slot: SlotClass) =>
  (props: HoldAreaProps): JSX.Element => {
    const [local, rest] = splitLive(props, [
      "children",
      "class",
      "id",
      "onContextMenu",
      "onKeyDown",
      "onPointerDown",
      "ref",
    ]);
    const context = holdOf(`${name}.Area`);
    const events = holdEvents(context, local);
    return (
      <div
        data-slot={dataSlot}
        {...rest}
        class={composeSlotClassName(slot, local.class)}
        ref={holder(context, local.ref)}
        id={local.id ?? context.id}
        data-hold-trigger=""
        data-cm=""
        onPointerDown={(event) => events.press(event)}
        onContextMenu={(event) => events.menu(event)}
        onKeyDown={(event) => events.key(event)}
      >
        {local.children}
      </div>
    );
  };

/** Hands the element that can be held to the root and to the app. */
const holder =
  (context: HoldContextValue, ref: unknown) =>
  (element: HTMLElement): void => {
    context.trigger.set(element);
    bindRef(element, ref as never);
  };
