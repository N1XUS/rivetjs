import { untrack } from "@rivetjs/reactivity";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { usePots } from "./context.ts";
import { usePot } from "./pot-context.ts";

const SLOTS = moneyPotsVariants();

/**
 * The props of the glass. `children` stand in the water: a picture, an icon. They take no presses, those belong to the pot.
 */
export interface MoneyPotsTankProps extends PartProps<"span"> {}

/** The glass. Its text color is the color of the water and of the drop. */
export const MoneyPotsTank = (props: MoneyPotsTankProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const { colorOf, levelOf } = usePots("MoneyPots.Tank");
  const { pot } = usePot("MoneyPots.Tank");
  return (
    <span
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.tank, local.class)}
      data-pot-tank=""
      style={{ color: pot().color ?? untrack(() => colorOf(pot())), ...(local.style as object) }}
    >
      <span class={SLOTS.water()} data-pot-water="" style={{ height: untrack(() => levelOf(pot())) }} />
      <canvas class={SLOTS.canvas()} data-pot-canvas="" />
      {pot().goal !== undefined && <span class={SLOTS.goal()} />}
      {local.children !== undefined && <span class={SLOTS.inside()}>{local.children}</span>}
    </span>
  );
};
