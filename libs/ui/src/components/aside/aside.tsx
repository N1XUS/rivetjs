import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { appLayoutVariants } from "../../../styles/src/components/app-layout/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useLayoutContext } from "../app-layout/context.ts";
import { PanelEdge } from "../app-layout/edge.tsx";
import type { PanelWidthProps } from "../app-layout/edge.tsx";
import { Ground } from "../app-layout/ground.tsx";
import { PanelTrigger } from "../app-layout/trigger.tsx";
import type { PanelTriggerProps } from "../app-layout/trigger.tsx";

const SLOTS = appLayoutVariants();

/** Props of the panel on the other side of the page. */
export interface AsideRootProps extends PartProps<"aside">, PanelWidthProps {
  /** Where there is no room beside the page: it slides over it, or is not there at all. @default "sheet" */
  phone?: "sheet" | "hidden";
  /** Whether new content comes up piece by piece when another heading tells that it is about something else. @default true */
  isAnimated?: boolean;
}

/** A panel with details of the page, on the side the menu does not stand on. */
export const AsideRoot = (props: AsideRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "isAnimated",
    "maxWidth",
    "minWidth",
    "phone",
    "resizable",
  ]);
  const layout = useLayoutContext("Aside");
  return (
    <aside
      data-slot="aside"
      aria-label={layout.label("aside")}
      {...rest}
      data-shell-aside={local.isAnimated === false ? "still" : ""}
      data-shell-follow="x"
      data-phone={local.phone ?? "sheet"}
      class={composeSlotClassName(SLOTS.aside, local.class)}
    >
      <Ground class={SLOTS.asideGround()} />
      <div data-shell-aside-inner data-shell-follow="y" class={SLOTS.asideInner()}>
        {local.children}
      </div>
      {local.resizable ? (
        <PanelEdge panel="aside" minWidth={local.minWidth} maxWidth={local.maxWidth} />
      ) : null}
    </aside>
  );
};

/** Opens and shuts the panel; stands anywhere in the layout, usually at the end of the bar. */
export const AsideTrigger = (props: PanelTriggerProps): JSX.Element => (
  <PanelTrigger {...props} panel="aside" />
);
