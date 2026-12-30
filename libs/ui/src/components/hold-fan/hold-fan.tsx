import { attachHoldFan } from "@rivetjs/cdk/hold-menu";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { holdFanVariants } from "../../../styles/src/components/hold-fan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import {
  Hold,
  holdActions,
  holdArea,
  holdButton,
  HoldItem,
  holdOf,
  holdTrigger,
} from "../hold-menu/hold.tsx";
import type {
  HoldActionsProps,
  HoldAreaProps,
  HoldButtonProps,
  HoldItemProps,
  HoldRootProps,
  HoldState,
  HoldTriggerProps,
} from "../hold-menu/hold.tsx";

/** The classes of all parts, made once. */
const SLOTS = holdFanVariants();

/**
 * Whether the fan is open, and the ways to open and close it. `useHoldFan()` returns it, and a `render`
 * function gets it.
 */
interface HoldFanState extends HoldState {}

/** Whether the fan is open, with `open()` and `close()`, for a part of yours inside of `HoldFan`. */
const useHoldFan = (): HoldFanState => holdOf("useHoldFan").state;

/** Props of the item together with its actions. */
interface HoldFanRootProps extends HoldRootProps {}

/** Holds an item and the actions that open around the finger when people hold it. */
const HoldFanRoot = (props: HoldFanRootProps): JSX.Element => <Hold attach={attachHoldFan} {...props} />;

/** Props of the item that is held. */
interface HoldFanTriggerProps extends HoldTriggerProps {}

/** The item that is held, a button. For an item with links or buttons in it take `HoldFan.Area`. */
const HoldFanTrigger: (props: HoldFanTriggerProps) => JSX.Element = holdTrigger(
  "HoldFan",
  "hold-fan-trigger",
  SLOTS.trigger,
);

/** Props of an item with links, buttons or fields in it. */
interface HoldFanAreaProps extends HoldAreaProps {}

/**
 * In place of the trigger, for an item with links, buttons or fields in it. A press on those stays their own, a hold anywhere opens the
 * actions. It is no button itself, so give keyboards a `HoldFan.Button` in it.
 */
const HoldFanArea: (props: HoldFanAreaProps) => JSX.Element = holdArea(
  "HoldFan",
  "hold-fan-area",
  SLOTS.area,
);

/** Props of the button with three dots. */
interface HoldFanButtonProps extends HoldButtonProps {}

/** The way to the actions that can be seen, a button with three dots. It gets the focus back. */
const HoldFanButton: (props: HoldFanButtonProps) => JSX.Element = holdButton(
  "HoldFan",
  "hold-fan-button",
  SLOTS.button,
);

/** Props of the box around the actions. */
interface HoldFanMenuProps extends HoldActionsProps {
  /** The actions, three to five `HoldFan.Item`s. */
  children?: Content;
}

/**
 * The actions around the finger. They are made only when somebody holds the item, so the server sends none of
 * them.
 */
const HoldFanMenu: (props: HoldFanMenuProps) => JSX.Element = holdActions({
  name: "HoldFan",
  dataSlot: "hold-fan",
  slots: SLOTS,
  before: () => (
    <>
      <span class={SLOTS.dot()} data-hold-dot="" aria-hidden="true" />
      <span class={SLOTS.word()} data-hold-word="" aria-hidden="true" />
    </>
  ),
});

/** Props of one round action. */
interface HoldFanItemProps extends HoldItemProps {
  /** What is seen of the action, an icon or a small picture. */
  icon: Content;
  /** The name of the action, one or two words. Shown above the fan while the finger is on it. */
  children?: Content;
}

/** One round action. It runs when the finger lets go on it, or on a press. */
const HoldFanItem = (props: HoldFanItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "icon"]);
  return (
    <HoldItem
      {...rest}
      class={composeSlotClassName(SLOTS.item, local.class)}
      name="HoldFan"
      slot="hold-fan-item"
    >
      {local.icon}
      <span class={SLOTS.itemLabel()}>{local.children}</span>
    </HoldItem>
  );
};

export { HoldFanRoot, HoldFanTrigger, HoldFanArea, HoldFanButton, HoldFanMenu, HoldFanItem, useHoldFan };
export type {
  HoldFanRootProps,
  HoldFanTriggerProps,
  HoldFanAreaProps,
  HoldFanButtonProps,
  HoldFanMenuProps,
  HoldFanItemProps,
  HoldFanState,
};
