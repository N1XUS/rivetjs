import { useContext } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { promptInputVariants } from "../../../styles/src/components/prompt-input/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { TooltipContent, TooltipRoot } from "../tooltip/tooltip.tsx";
import { PromptInputContext } from "./context.ts";

const SLOTS = promptInputVariants();

/** Props of a button in the toolbar, which take every prop of a `Button`. */
export interface PromptInputActionProps extends ButtonRootProps {
  /** Tooltip content (ui Tooltip around the button). */
  tooltip?: Content;
}

/** A button in the toolbar. It is off while the composer is off. */
export const PromptInputAction = (props: PromptInputActionProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "tooltip", "variant", "size", "isIconOnly", "isDisabled"]);
  const context = useContext(PromptInputContext);
  const tooltip = local.tooltip;
  /** Draws the button, with or without a tooltip around it. */
  const button = () => (
    <ButtonRoot
      variant={local.variant ?? "ghost"}
      size={local.size ?? "sm"}
      isIconOnly={local.isIconOnly ?? true}
      class={composeTwRenderProps(local.class as never, SLOTS.action())}
      isDisabled={local.isDisabled ?? !!context.disabled?.()}
      data-slot="prompt-input-action"
      {...rest}
    />
  );
  if (tooltip == null) return button();
  return (
    <TooltipRoot delay={400}>
      {button()}
      <TooltipContent>{tooltip}</TooltipContent>
    </TooltipRoot>
  );
};
