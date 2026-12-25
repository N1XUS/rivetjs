// HoldMenu: hold an item, it lifts out of its place and drops a menu. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachHoldMenu` of `@rivetjs/cdk/hold-menu`; `hold.tsx` holds what HoldFan needs too.
// - The server renders the trigger only. The menu is rendered on the overlay layer when a finger rests on the trigger.
import { attachHoldMenu } from "@rivetjs/cdk/hold-menu";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { holdMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
import type { HoldMenuVariants } from "../../../styles/src/components/hold-menu/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { Hold, HoldContext, HoldItem, HoldLayer, HoldTrigger } from "./hold.tsx";
import type { HoldItemProps, HoldRootProps, HoldTriggerProps } from "./hold.tsx";

const SLOTS = holdMenuVariants();

/* -------------------------------------------------------------------------------------------------
 * HoldMenu Root
 * -----------------------------------------------------------------------------------------------*/
interface HoldMenuRootProps extends HoldRootProps {}

const HoldMenuRoot = (props: HoldMenuRootProps): JSX.Element => <Hold attach={attachHoldMenu} {...props} />;

/* -------------------------------------------------------------------------------------------------
 * HoldMenu Trigger
 * -----------------------------------------------------------------------------------------------*/
interface HoldMenuTriggerProps extends HoldTriggerProps {}

const HoldMenuTrigger = (props: HoldMenuTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <HoldTrigger {...rest} class={composeSlotClassName(SLOTS.trigger, local.class)} slot="hold-menu-trigger" />;
};

/* -------------------------------------------------------------------------------------------------
 * HoldMenu Menu
 * -----------------------------------------------------------------------------------------------*/
interface HoldMenuMenuProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  class?: string;
  /** `HoldMenu.Item`s. */
  children?: Content;
  /** Name of the menu. Without it, the name of the trigger. */
  "aria-label"?: string;
}

const HoldMenuMenu = (props: HoldMenuMenuProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["aria-label", "children", "class"]);
  const context = useContext(HoldContext)!;
  return (
    <HoldLayer slot="hold-menu-layer" class={SLOTS.layer()} backdropClass={SLOTS.backdrop()}>
      <div
        {...rest}
        class={composeSlotClassName(SLOTS.menu, local.class)}
        data-slot="hold-menu"
        data-hold-menu=""
        role="menu"
        tabIndex={-1}
        aria-label={local["aria-label"]}
        aria-labelledby={local["aria-label"] ? undefined : context.trigger()?.id}
      >
        {local.children}
      </div>
    </HoldLayer>
  );
};

/* -------------------------------------------------------------------------------------------------
 * HoldMenu Item
 * -----------------------------------------------------------------------------------------------*/
interface HoldMenuItemProps extends HoldItemProps {
  icon?: Content;
  /** @default "default" */
  color?: HoldMenuVariants["color"];
  /**
   * The action takes the item away. The lifted item disappears, then `onAction` is called: remove the item from your data there. An
   * item that is still on the page after that comes back.
   */
  isDismissing?: boolean;
}

const HoldMenuItem = (props: HoldMenuItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "color", "icon"]);
  return (
    <HoldItem {...rest} class={holdMenuVariants({ color: local.color }).item({ class: local.class })} slot="hold-menu-item">
      <span class={SLOTS.itemLabel()}>{local.children}</span>
      {local.icon}
    </HoldItem>
  );
};

export { HoldMenuRoot, HoldMenuTrigger, HoldMenuMenu, HoldMenuItem };
export type { HoldMenuRootProps, HoldMenuTriggerProps, HoldMenuMenuProps, HoldMenuItemProps };
