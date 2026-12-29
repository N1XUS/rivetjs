import { Dialog } from "@rivetjs/cdk/dialog";
import { isMicListOpen, setMicListOpen } from "@rivetjs/cdk/mic-selector";
import { Popover as PopoverPrimitive } from "@rivetjs/cdk/popover";
import type { PopoverProps as PopoverPrimitiveProps } from "@rivetjs/cdk/popover";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { SurfaceContext } from "../surface/index.ts";
import { slotsFor, useMic } from "./context.ts";
import { MicSelectorLevelMeter } from "./level-meter.tsx";
import { MicSelectorList } from "./list.tsx";
import { MicSelectorStatus } from "./status.tsx";

/** What the root decides about the popover, so an app cannot. */
type OwnPopoverProps = "children" | "class" | "isOpen" | "defaultOpen" | "onOpenChange" | "triggerRef";

/** Props of the popover, which takes every other prop of the one in the cdk. */
export interface MicSelectorPopoverProps extends Omit<PopoverPrimitiveProps, OwnPopoverProps> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in the popover. @default List, and a Footer with LevelMeter and Status */
  children?: Content;
}

const DEFAULT_SURFACE = { variant: "default" as const };

/** The list and what belongs to it, under the whole control and not under the arrow. */
export const MicSelectorPopover = (props: MicSelectorPopoverProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, ["class", "children", "placement"]);
  const { label, root, state, variant } = useMic("MicSelector.Popover");
  const slots = slotsFor(variant);
  return (
    <Provider token={SurfaceContext} value={DEFAULT_SURFACE}>
      <PopoverPrimitive
        {...rest}
        class={composeSlotClassName(slots.popover, local.class)}
        data-slot="mic-selector-popover"
        placement={local.placement ?? "bottom start"}
        triggerRef={() => root()}
        isOpen={() => isMicListOpen(state)}
        onOpenChange={(isOpen) => setMicListOpen(state, isOpen)}
      >
        <Dialog aria-label={label("microphone")} class={slots.dialog()}>
          {local.children ?? (
            <>
              <MicSelectorList />
              <MicSelectorFooter>
                <MicSelectorLevelMeter />
                <MicSelectorStatus />
              </MicSelectorFooter>
            </>
          )}
        </Dialog>
      </PopoverPrimitive>
    </Provider>
  );
};

/** Props of the footer, which takes every attribute of a `div`. */
export type MicSelectorFooterProps = PartProps<"div">;

/** Under the list, behind a line: the level, the status and what you add. */
export const MicSelectorFooter = (props: MicSelectorFooterProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { variant } = useMic("MicSelector.Footer");
  return (
    <div {...rest} class={composeSlotClassName(slotsFor(variant).foot, local.class)}>
      {local.children}
    </div>
  );
};
