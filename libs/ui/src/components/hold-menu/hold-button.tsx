import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Ellipsis } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { holdOf } from "./context.ts";
import type { HoldState, SlotClass } from "./context.ts";
import { appAllows } from "./hold-events.ts";
import type { ButtonClick } from "./hold-events.ts";

/** Props of the button that opens the actions with a press. */
export interface HoldButtonProps
  extends Omit<PartProps<"button">, "disabled" | "type">, DOMRenderProps<"button", HoldState> {
  /** An icon or words of yours. @default three dots */
  children?: Content;
  /** What it is called for people who do not see the dots. @default "Actions" */
  "aria-label"?: string;
}

/** Makes the button that opens the actions with a press: `holdButton("HoldMenu", "hold-menu-button", SLOTS.button)`. */
export const holdButton =
  (name: string, dataSlot: string, slot: SlotClass) =>
  (props: HoldButtonProps): JSX.Element => {
    const [local, rest] = splitLive(props, ["children", "class", "onClick", "render"]);
    const context = holdOf(`${name}.Button`);
    /** Lets the app go first, then opens. The button gets the focus back. */
    const click = (event: ButtonClick): void => {
      if (appAllows(local.onClick, event)) context.hold()?.click(event, event.currentTarget);
    };
    /** Says to screen readers whether the actions are open. */
    const isExpanded = (): "true" | "false" => (context.state.isOpen() ? "true" : "false");
    /** Says to screen readers that an element of the app is off. */
    const isOff = (): "true" | undefined => (context.isDisabled() ? "true" : undefined);
    if (local.render) {
      return local.render(
        {
          "data-slot": dataSlot,
          "aria-label": local.children === undefined ? "Actions" : undefined,
          ...rest,
          class: composeSlotClassName(slot, local.class),
          "data-hold-button": "",
          "aria-haspopup": "menu",
          "aria-expanded": isExpanded,
          "aria-disabled": isOff,
          onClick: click,
          children: local.children ?? <Icon icon={Ellipsis} />,
        } as never,
        context.state,
      );
    }
    return (
      <button
        type="button"
        data-slot={dataSlot}
        aria-label={local.children === undefined ? "Actions" : undefined}
        disabled={context.isDisabled()}
        {...rest}
        class={composeSlotClassName(slot, local.class)}
        data-hold-button=""
        aria-haspopup="menu"
        aria-expanded={isExpanded()}
        onClick={click}
      >
        {local.children ?? <Icon icon={Ellipsis} />}
      </button>
    );
  };
