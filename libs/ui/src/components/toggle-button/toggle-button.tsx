// Ported from HeroUI v3.2.6 packages/react/src/components/toggle-button/toggle-button.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { ToggleButton as ToggleButtonPrimitive } from "@rivetjs/cdk/toggle-button";
import type {
  ToggleButtonProps as ToggleButtonPrimitiveProps,
  ToggleButtonRenderProps,
} from "@rivetjs/cdk/toggle-button";
import { useContext } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ToggleButtonVariants } from "../../../styles/src/components/toggle-button/index.ts";
import { toggleButtonVariants } from "../../../styles/src/components/toggle-button/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { renderClass, hasLiveProp, splitLive } from "../../utils/live.tsx";
import { ToggleButtonGroupContext } from "../toggle-button-group/toggle-button-group-context.ts";

/** Props of the button: whether it is pressed, how it looks and what happens on a change. */
interface ToggleButtonRootProps extends ToggleButtonPrimitiveProps, ToggleButtonVariants {}

/** The props that change the class of the button. */
const STYLE_PROPS = ["class", "isIconOnly", "size", "variant"] as const;

/**
 * A button that stays pressed until the next press. In a `ToggleButtonGroup` it takes the size of the group.
 */
const ToggleButtonRoot = (props: ToggleButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isIconOnly", "size", "style", "variant"]);
  const groupContext = useContext(ToggleButtonGroupContext);

  /** The size of the button: its own, else the one of the group around it. */
  const finalSize = () => local.size ?? groupContext?.size;

  /** Our class for the look of the button, without the one of the app. */
  const styles = () =>
    toggleButtonVariants({
      isIconOnly: local.isIconOnly,
      size: finalSize(),
      variant: local.variant,
    });

  // A constant of the body, not inline: the build can send only such a function with a page from the server.
  /** The class of the button, ours and the app's together. */
  const classOf = (): string | ((values: ToggleButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, styles());
  const cls =
    hasLiveProp(props, STYLE_PROPS) || hasLiveProp(groupContext, ["size"])
      ? (values: ToggleButtonRenderProps) => renderClass(classOf(), values)
      : classOf();

  return (
    <ToggleButtonPrimitive class={cls} data-slot="toggle-button" style={local.style} {...rest}>
      {local.children}
    </ToggleButtonPrimitive>
  );
};

export { ToggleButtonRoot };

export type { ToggleButtonRootProps };
