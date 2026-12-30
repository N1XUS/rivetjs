import { Portal } from "@rivetjs/cdk/portal";
import { onCleanup } from "@rivetjs/reactivity";
import { ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { portalTheme } from "../../utils/portal-theme.ts";
import { holdOf } from "./context.ts";
import type { SlotClass } from "./context.ts";

/** Props of the box with the actions, which takes every attribute of a `div`. */
export interface HoldActionsProps extends PartProps<"div"> {
  /** The actions, one item for each. */
  children?: Content;
  /** Name of the actions. Without it, the name of the trigger. */
  "aria-label"?: string;
  /** Added to the classes of the element between the page and the actions. */
  backdropClass?: string;
}

/** What a menu and a fan tell the layer about themselves. */
interface ActionsSetup {
  /** Name of the component, for errors: `HoldMenu`. */
  name: string;
  /** The `data-slot` of the box; the layer around it adds `-layer`. */
  dataSlot: string;
  /** The classes of the layer, of what dims the page, and of the box. */
  slots: Record<"backdrop" | "layer" | "menu", SlotClass>;
  /** Draws what stands before the box, such as the dot and the word of a fan. */
  before?: () => Content;
}

/**
 * Makes the box with the actions, on top of the page only from the first touch until everything has closed:
 * `holdActions({ name: "HoldMenu", dataSlot: "hold-menu", slots: SLOTS })`.
 */
export const holdActions =
  (setup: ActionsSetup) =>
  (props: HoldActionsProps): JSX.Element => {
    portalTheme();
    const [local, rest] = splitLive(props, ["aria-label", "backdropClass", "children", "class"]);
    const context = holdOf(`${setup.name}.Menu`);
    /** The layer, made anew each time somebody holds the item. */
    const drawLayer = (): JSX.Element => {
      const layer = createRef<HTMLDivElement>();
      onCleanup(() => context.hold()?.place(undefined));
      return (
        <Portal onPlaced={() => context.hold()?.place(layer() ?? undefined)}>
          <div
            ref={layer}
            class={setup.slots.layer()}
            data-slot={`${setup.dataSlot}-layer`}
            data-hold-layer=""
          >
            <div
              class={composeSlotClassName(setup.slots.backdrop, local.backdropClass)}
              data-hold-backdrop=""
            />
            {setup.before?.()}
            <div
              data-slot={setup.dataSlot}
              {...rest}
              class={composeSlotClassName(setup.slots.menu, local.class)}
              data-hold-menu=""
              role="menu"
              tabIndex={-1}
              aria-label={local["aria-label"]}
              aria-labelledby={local["aria-label"] ? undefined : context.trigger()?.id}
            >
              {local.children}
            </div>
          </div>
        </Portal>
      );
    };
    return <Show when={context.isRendered()}>{() => drawLayer()}</Show>;
  };
