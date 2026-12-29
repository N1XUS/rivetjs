import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { useLayoutContext } from "./context.ts";
import { cssLength } from "./length.ts";
import type { PanelName } from "./state.ts";

const SLOTS = appLayoutVariants();

/** How far the edge of a panel can be pulled. */
export interface PanelWidthProps {
  /** Lets people pull the edge of the panel to make it wider and narrower. @default false */
  resizable?: boolean;
  /** The narrowest width it stays open at, in pixels or as a CSS length; pulled further, it folds. @default 176 */
  minWidth?: number | string;
  /** The widest it gets, in pixels or as a CSS length. @default 340 */
  maxWidth?: number | string;
}

/** What the edge needs to know of its panel. */
interface PanelEdgeProps extends PanelWidthProps {
  /** The panel this is the edge of. */
  panel: PanelName;
}

/** Gives a width to screen readers, which take numbers only. */
const spoken = (width: number | string | undefined, usual: number): number =>
  typeof width === "number" ? width : usual;

/** The edge of a panel: a hand or the arrow keys pull it, a double click brings the usual width back. */
export const PanelEdge = (props: PanelEdgeProps): JSX.Element => {
  const layout = useLayoutContext("The edge of a panel");
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-orientation="vertical"
      aria-label={layout.label(props.panel === "menu" ? "resizeMenu" : "resizeAside")}
      aria-valuemin={spoken(props.minWidth, 176)}
      aria-valuemax={spoken(props.maxWidth, 340)}
      aria-valuenow={layout.usualWidth(props.panel)}
      data-slot="app-layout-edge"
      data-shell-edge={props.panel}
      data-least={cssLength(props.minWidth)}
      data-most={cssLength(props.maxWidth)}
      class={SLOTS.edge()}
      onPointerUp={(event) => void layout.wake(event)}
    />
  );
};
