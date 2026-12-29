import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Minus, Plus } from "lucide";

import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useHomeContext } from "./context.ts";
import type { HomePlanState } from "./context.ts";
import { SLOTS } from "./slots.ts";

/** How much closer one press goes. */
const STEP = 1.5;

/** Props of `HomePlan.ZoomControls`: how close the home is, with a way back. */
export interface HomePlanZoomControlsProps extends ElementProps<"div"> {
  /** What stands in the group. @default farther, the zoom, closer */
  children?: PartChildren<HomePlanState>;
}

/** How close it is, with a way back. There from the moment somebody goes closer. */
export const HomePlanZoomControls = (props: HomePlanZoomControlsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { focusHome, formatZoom, home, labels } = useHomeContext("HomePlan.ZoomControls");
  /** Whether there is something to go back from. */
  const isCloser = (): boolean => home.zoom() > 1.01;
  /** Moves the focus to the home when the pressed button goes. */
  const leave = (): void => {
    if (!untrack(isCloser)) focusHome();
  };
  return (
    <div
      role="group"
      aria-label={labels().zoom}
      data-slot="home-plan-zoom"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.zoom, local.class)}
      data-home-plan-controls=""
      data-shown={isCloser() ? "" : undefined}
    >
      {local.children === undefined ? (
        <>
          <button
            type="button"
            aria-label={labels().farther}
            class={SLOTS.zoomButton()}
            data-slot="home-plan-farther"
            onClick={() => {
              home.zoomBy(1 / STEP);
              leave();
            }}
          >
            <Icon icon={Minus} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={`${formatZoom(home.zoom())}, ${labels().resetZoom}`}
            class={SLOTS.zoomValue()}
            data-slot="home-plan-zoom-value"
            onClick={() => {
              home.resetZoom();
              leave();
            }}
          >
            {formatZoom(home.zoom())}
          </button>
          <button
            type="button"
            aria-label={labels().closer}
            class={SLOTS.zoomButton()}
            data-slot="home-plan-closer"
            onClick={() => home.zoomBy(STEP)}
          >
            <Icon icon={Plus} aria-hidden="true" />
          </button>
        </>
      ) : (
        renderChildren(local.children, home)
      )}
    </div>
  );
};
