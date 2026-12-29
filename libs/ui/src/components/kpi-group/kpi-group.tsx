import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { KpiGroupVariants } from "../../../styles/src/components/kpi-group/index.ts";
import { kpiGroupVariants } from "../../../styles/src/components/kpi-group/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = kpiGroupVariants();

/** Props of the shared surface under several `Kpi` cards. */
interface KpiGroupRootProps extends Omit<JSX.IntrinsicElements["div"], "class">, KpiGroupVariants {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** One surface for several `Kpi` cards, which share its width and wrap on a narrow screen. */
const KpiGroupRoot = (props: KpiGroupRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "orientation"]);
  return (
    <div
      role="group"
      class={kpiGroupVariants({ orientation: local.orientation }).base({ class: local.class })}
      data-slot="kpi-group"
      data-orientation={local.orientation ?? "horizontal"}
      {...rest}
    >
      {local.children}
    </div>
  );
};

/** Props of the line between two cards. */
type KpiGroupSeparatorProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** A thin line between two cards, across the direction of the group. Screen readers skip it. */
const KpiGroupSeparator = (props: KpiGroupSeparatorProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  return (
    <span
      aria-hidden="true"
      class={composeSlotClassName(SLOTS.separator, local.class)}
      data-slot="kpi-group-separator"
      {...rest}
    />
  );
};

export { KpiGroupRoot, KpiGroupSeparator };
export type { KpiGroupRootProps, KpiGroupSeparatorProps };
