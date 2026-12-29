// Ported from HeroUI v3.2.6 packages/react/src/components/close-button/close-button.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { Button as ButtonPrimitive } from "@rivetjs/cdk/button";
import type { ButtonProps as ButtonPrimitiveProps } from "@rivetjs/cdk/button";
import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { X } from "lucide";

import type { CloseButtonVariants } from "../../../styles/src/components/close-button/index.ts";
import { closeButtonVariants } from "../../../styles/src/components/close-button/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { inertAttrs, inertButton } from "../../utils/inert-button.ts";
import { hasLiveProp, liveClass, splitLive } from "../../utils/live.tsx";

/** Props of the button: its icon, whether it can be used, and what happens on a press. */
interface CloseButtonRootProps extends ButtonPrimitiveProps, CloseButtonVariants {}

// A mark for the build, which may draw a plain `<button>` here. What it promises: `../button/CLAUDE.md`.
// @rivet-native CloseButtonRoot(children,class,variant,isDisabled,id)
/**
 * The small button that closes what it stands in, such as an alert or a dialog. It shows a cross unless
 * `children` say otherwise, and screen readers read "Close" unless `aria-label` does.
 */
const CloseButtonRoot = (props: CloseButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "slot", "style", "variant"]);
  /** The class of the button, ours and the app's together. */
  const classOf = (): string | ((values: never) => string) =>
    composeTwRenderProps(local.class as never, closeButtonVariants({ variant: local.variant }));
  const cls = liveClass(hasLiveProp(local, ["class", "variant"]), classOf);
  if (inertButton(props)) {
    const attrs = inertAttrs(props, "close-button", cls as string);
    // Two returns: a fixed cross needs no marker in the page for a child that may change.
    if (local.children == null)
      return (
        <button aria-label="Close" {...attrs}>
          <Icon icon={X} size={16} data-slot="close-button-icon" />
        </button>
      );
    return (
      <button aria-label="Close" {...attrs}>
        {local.children as never}
      </button>
    );
  }

  return (
    <ButtonPrimitive
      aria-label="Close"
      class={cls as never}
      data-slot="close-button"
      slot={local.slot}
      style={local.style}
      type="button"
      {...rest}
    >
      {local.children ?? <Icon icon={X} size={16} data-slot="close-button-icon" />}
    </ButtonPrimitive>
  );
};

export { CloseButtonRoot };

export type { CloseButtonRootProps };
