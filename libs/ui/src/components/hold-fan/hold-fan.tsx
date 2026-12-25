// HoldFan: hold an item, three to five actions open around the finger. Spec: docs/design/specs/2026-12-23-touch-components-design.md.
// - Behaviour is `attachHoldFan` of `@rivetjs/cdk/hold-menu`; trigger, layer and items are the ones of HoldMenu (`hold.tsx`).
// - The server renders the trigger only. The actions are rendered on the overlay layer when a finger rests on the trigger.
import { attachHoldFan } from "@rivetjs/cdk/hold-menu";
import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { holdFanVariants } from "../../../styles/src/components/hold-fan/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { Hold, HoldContext, HoldItem, HoldLayer, HoldTrigger } from "../hold-menu/hold.tsx";
import type { HoldItemProps, HoldRootProps, HoldTriggerProps } from "../hold-menu/hold.tsx";

const SLOTS = holdFanVariants();

/* -------------------------------------------------------------------------------------------------
 * HoldFan Root
 * -----------------------------------------------------------------------------------------------*/
interface HoldFanRootProps extends HoldRootProps {}

const HoldFanRoot = (props: HoldFanRootProps): JSX.Element => <Hold attach={attachHoldFan} {...props} />;

/* -------------------------------------------------------------------------------------------------
 * HoldFan Trigger
 * -----------------------------------------------------------------------------------------------*/
interface HoldFanTriggerProps extends HoldTriggerProps {}

const HoldFanTrigger = (props: HoldFanTriggerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return <HoldTrigger {...rest} class={composeSlotClassName(SLOTS.trigger, local.class)} slot="hold-fan-trigger" />;
};

/* -------------------------------------------------------------------------------------------------
 * HoldFan Menu
 * -----------------------------------------------------------------------------------------------*/
interface HoldFanMenuProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  class?: string;
  /** Three to five `HoldFan.Item`s. */
  children?: Content;
  /** Name of the actions. Without it, the name of the trigger. */
  "aria-label"?: string;
}

const HoldFanMenu = (props: HoldFanMenuProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["aria-label", "children", "class"]);
  const context = useContext(HoldContext)!;
  return (
    <HoldLayer
      slot="hold-fan-layer"
      class={SLOTS.layer()}
      backdropClass={SLOTS.backdrop()}
      before={
        <>
          <span class={SLOTS.dot()} data-hold-dot="" aria-hidden="true" />
          <span class={SLOTS.word()} data-hold-word="" aria-hidden="true" />
        </>
      }
    >
      <div
        {...rest}
        class={composeSlotClassName(SLOTS.menu, local.class)}
        data-slot="hold-fan"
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
 * HoldFan Item
 * -----------------------------------------------------------------------------------------------*/
interface HoldFanItemProps extends HoldItemProps {
  /** The action, as a picture. */
  icon: Content;
  /** One word: the name of the action. Shown while the finger is on it. */
  children?: Content;
}

const HoldFanItem = (props: HoldFanItemProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "icon"]);
  return (
    <HoldItem {...rest} class={composeSlotClassName(SLOTS.item, local.class)} slot="hold-fan-item">
      {local.icon}
      <span class={SLOTS.itemLabel()}>{local.children}</span>
    </HoldItem>
  );
};

export { HoldFanRoot, HoldFanTrigger, HoldFanMenu, HoldFanItem };
export type { HoldFanRootProps, HoldFanTriggerProps, HoldFanMenuProps, HoldFanItemProps };
