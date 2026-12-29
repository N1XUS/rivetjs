import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { contextMeterVariants } from "../../../styles/src/components/context-meter/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { AnimatedNumberRoot } from "../animated-number/animated-number.tsx";
import { PopoverContent } from "../popover/popover.tsx";
import type { PopoverContentProps } from "../popover/popover.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";
import { ContextMeterBar } from "./bar.tsx";
import { useMeter } from "./context.ts";
import { ContextMeterFooter } from "./footer.tsx";
import { ContextMeterList } from "./list.tsx";
import type { DivProps } from "./types.ts";

const SLOTS = contextMeterVariants();

/** The props of our Popover that the panel does not decide itself. */
type PanelProps = Omit<PopoverContentProps, "children" | "class" | "dialog" | "title">;

/** Props of the panel that the button opens. */
export interface ContextMeterPopoverProps extends PanelProps {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in the panel, in your order. @default `Header`, `Bar`, `List` and `Footer` */
  children?: Content;
}

/** The panel that says what takes the room. */
export const ContextMeterPopover = (props: ContextMeterPopoverProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { meter, label, percentText } = useMeter("ContextMeter.Popover");
  return (
    <PopoverContent
      placement="top start"
      data-slot="context-meter-popover"
      aria-label={label("trigger")(percentText(meter.percent()))}
      {...rest}
      class={composeSlotClassName(SLOTS.popover, local.class)}
    >
      <div class={SLOTS.panel()} data-full={meter.isNearlyFull() ? "true" : undefined}>
        {local.children ?? (
          <>
            <ContextMeterHeader />
            <ContextMeterBar />
            <ContextMeterList />
            <ContextMeterFooter />
          </>
        )}
      </div>
    </PopoverContent>
  );
};

/** Says "Plenty of room" and "124K of 200K" above the bar. */
export const ContextMeterHeader = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { meter, label, tokensText } = useMeter("ContextMeter.Header");
  return (
    <div data-slot="context-meter-header" {...rest} class={composeSlotClassName(SLOTS.header, local.class)}>
      {local.children ?? (
        <>
          <TextSwapRoot class={SLOTS.title()}>
            {label(meter.isNearlyFull() ? "nearlyFull" : "title")}
          </TextSwapRoot>
          <AnimatedNumberRoot
            class={SLOTS.used()}
            value={meter.used()}
            formatText={(value) => label("used")(tokensText(value), tokensText(meter.limit()))}
          />
        </>
      )}
    </div>
  );
};
