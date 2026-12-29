// Ported from HeroUI v3.2.6 packages/react/src/components/toolbar/toolbar.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import { SeparatorContext } from "@rivetjs/cdk/separator";
import { ToggleButtonGroupContext } from "@rivetjs/cdk/toggle-button-group";
import { Toolbar as ToolbarPrimitive } from "@rivetjs/cdk/toolbar";
import type { ToolbarProps as ToolbarPrimitiveProps, ToolbarRenderProps } from "@rivetjs/cdk/toolbar";
import { Provider } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { ToolbarVariants } from "../../../styles/src/components/toolbar/index.ts";
import { toolbarVariants } from "../../../styles/src/components/toolbar/index.ts";
import { composeTwRenderProps } from "../../utils/compose.tsx";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";

/**
 * Props of the toolbar: its direction (read once), whether it has a ground of its own, and its name for
 * screen readers.
 */
interface ToolbarRootProps extends ToolbarPrimitiveProps, ToolbarVariants {}

/**
 * Controls that share one Tab: the arrow keys go from one to the next. A `ToggleButtonGroup` inside takes the
 * direction of the toolbar, a `Separator` stands across it.
 */
const ToolbarRoot = (props: ToolbarRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isAttached", "orientation"]);
  const orientation = local.orientation ?? "horizontal";
  /** The class of the toolbar, ours and the app's together. */
  const classOf = () =>
    composeTwRenderProps(
      local.class as never,
      toolbarVariants({ isAttached: local.isAttached, orientation }),
    ) as string | ((v: ToolbarRenderProps) => string);
  const cls = hasLiveProp(local, ["class", "isAttached"])
    ? (values: ToolbarRenderProps) => renderClass(classOf(), values)
    : classOf();
  const toggleContext = { orientation };
  const separatorContext = {
    orientation: orientation === "horizontal" ? ("vertical" as const) : ("horizontal" as const),
  };
  /** The toolbar with its controls, made inside the providers because JSX makes its elements at once. */
  const content = () => (
    <ToolbarPrimitive class={cls as never} data-slot="toolbar" orientation={orientation} {...rest}>
      {local.children}
    </ToolbarPrimitive>
  );

  return (
    <Provider token={ToggleButtonGroupContext} value={toggleContext as never}>
      <Provider token={SeparatorContext} value={separatorContext as never}>
        {content()}
      </Provider>
    </Provider>
  );
};

export { ToolbarRoot };
export type { ToolbarRootProps };
