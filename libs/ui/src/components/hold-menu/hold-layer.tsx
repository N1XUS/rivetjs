import { Portal } from "@rivetjs/cdk/portal";
import { onCleanup, useContext } from "@rivetjs/reactivity";
import { ref as createRef, Show } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { portalTheme } from "../../utils/portal-theme.ts";
import { HoldContext } from "./context.ts";

/** What a menu and a fan put into the layer on top of the page. */
interface HoldLayerProps {
  /** The `data-slot` of the layer, for styles. */
  slot: string;
  /** Classes of the layer, which covers the whole page. */
  class?: string;
  /** Classes of the element between the page and the actions. */
  backdropClass?: string;
  /** Before the actions: the name and the dot of the fan. */
  before?: Content;
  /** The menu element with the actions. */
  children?: Content;
}

/** Draws the actions on top of the page, only from the first touch until everything has closed. */
export const HoldLayer = (props: HoldLayerProps): JSX.Element => {
  portalTheme();
  const context = useContext(HoldContext)!;
  return (
    <Show when={context.isRendered()}>
      {() => {
        const layer = createRef<HTMLDivElement>();
        onCleanup(() => context.hold()?.place(undefined));
        return (
          <Portal onPlaced={() => context.hold()?.place(layer() ?? undefined)}>
            <div ref={layer} class={props.class} data-slot={props.slot} data-hold-layer="">
              <div class={props.backdropClass} data-hold-backdrop="" />
              {props.before}
              {props.children}
            </div>
          </Portal>
        );
      }}
    </Show>
  );
};
