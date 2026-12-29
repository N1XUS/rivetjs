import { Icon } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { PanelLeftClose, PanelRightClose } from "lucide";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "./context.ts";
import { isPanelOpen } from "./state.ts";
import type { PanelName } from "./state.ts";

const SLOTS = appLayoutVariants();

/** Props of a button that opens and shuts a panel. The children replace our icon. */
export type PanelTriggerProps = PartProps<"button">;

/** What the button needs beside the props of the app. */
interface TriggerOptions extends PanelTriggerProps {
  /** The panel it opens and shuts. */
  panel: PanelName;
}

/** Says aloud whether the panel is open, once the layout has been measured; before that nobody knows. */
const expandedOf = (isKnown: boolean, isOpen: boolean): "true" | "false" | undefined => {
  if (!isKnown) return undefined;
  return isOpen ? "true" : "false";
};

/** Opens and shuts one panel of the layout around it, wherever it stands. */
export const PanelTrigger = (props: TriggerOptions): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "panel"]);
  const layout = useLayoutContext("The button of a panel");
  const panel = local.panel;
  const { [panel]: state } = layout.state;
  /** Opens a shut panel and shuts an open one. */
  const toggle = (): void => (panel === "menu" ? layout.toggle() : layout.toggleAside());
  return (
    <button
      type="button"
      data-slot="app-layout-trigger"
      aria-label={layout.label(panel === "menu" ? "menuButton" : "asideButton")}
      {...rest}
      aria-expanded={expandedOf(state.isOver() !== undefined, isPanelOpen(state))}
      data-shell-trigger={panel}
      data-shell-corner={panel}
      class={composeSlotClassName(SLOTS.trigger, local.class)}
      onClick={() => toggle()}
    >
      {local.children ?? (
        <Icon
          icon={panel === "menu" ? PanelLeftClose : PanelRightClose}
          size={16}
          class={SLOTS.triggerIcon()}
        />
      )}
    </button>
  );
};
