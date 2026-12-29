// Ported from HeroUI v3.2.6 packages/react/src/components/switch-group/switch-group.tsx (Apache-2.0, © 2025 NextUI Inc.; modified).
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import type { SwitchGroupVariants } from "../../../styles/src/components/switch-group/index.ts";
import { switchGroupVariants } from "../../../styles/src/components/switch-group/index.ts";
import type { DOMRenderProps } from "../../utils/dom.tsx";
import { dom } from "../../utils/dom.tsx";
import { splitLive } from "../../utils/live.tsx";

/** Props of the group, whatever element it is drawn as. */
interface SwitchGroupRootProps<E extends keyof JSX.IntrinsicElements = "div"> extends DOMRenderProps<
  E,
  undefined
> {
  /** The `Switch`es of the group. Each keeps its own value. */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Whether the switches stand one under the other or side by side. @default "vertical" */
  orientation?: SwitchGroupVariants["orientation"];
}

/** Props of the group that is drawn as a `div`, the default. */
type SwitchGroupRootDivProps = SwitchGroupRootProps &
  Omit<JSX.IntrinsicElements["div"], keyof SwitchGroupRootProps>;

/** The functions that give the class of each part. */
type SwitchGroupSlots = ReturnType<typeof switchGroupVariants>;

/** The classes of all parts for one look, made once. */
const SLOTS: Record<string, SwitchGroupSlots> = {};
/** Gives the classes of all parts for an `orientation`, and makes them the first time it is asked. */
const slotsFor = (orientation: SwitchGroupVariants["orientation"]): SwitchGroupSlots =>
  (SLOTS[String(orientation)] ??= switchGroupVariants({ orientation }));

/** Several switches in one column or row. It only places them: it has no value and no name of its own. */
const SwitchGroupRoot = <E extends keyof JSX.IntrinsicElements = "div">(
  props: SwitchGroupRootProps<E> & JSX.IntrinsicElements[E],
): JSX.Element => {
  const [local, rest] = splitLive(props as SwitchGroupRootDivProps, ["children", "class", "orientation"]);

  return (
    <dom.div
      data-slot="switch-group"
      {...rest}
      class={slotsFor(local.orientation).base({ className: local.class })}
    >
      <dom.div class={slotsFor(local.orientation).items()} data-slot="switch-group-items">
        {local.children}
      </dom.div>
    </dom.div>
  );
};

export { SwitchGroupRoot };
export type { SwitchGroupRootProps, SwitchGroupRootDivProps };
