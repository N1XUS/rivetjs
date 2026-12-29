import { DAY_WIDTH, FIELD } from "@rivetjs/cdk/cashflow-line";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { styleOf } from "../../utils/given-style.ts";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useCashflow } from "./context.ts";
import { CashflowLineDrawing } from "./drawing.tsx";
import { CashflowLineItems } from "./items.tsx";
import { CashflowLineTicks } from "./ticks.tsx";
import { CashflowLineTip } from "./tip.tsx";

const SLOTS = cashflowLineVariants();

/** Props of the box with the line and the bills. */
export interface CashflowLineFieldProps extends PartProps<"div"> {
  /** What stands on top of the line. @default Items, Ticks and Tip */
  children?: Content;
}

/** The line, zero, today, and what stands on it. Its height is fixed: three bills on top of each other fit under the line. */
export const CashflowLineField = (props: CashflowLineFieldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onKeyDown", "onPointerDown", "ref", "style"]);
  const { attach, dateOfItem, first, month, words } = useCashflow("CashflowLine.Field");
  const { axis } = month;
  return (
    <div
      data-slot="cashflow-line-field"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.field, local.class)}
      data-cashflow-field=""
      style={{ ...styleOf(local.style), height: `${FIELD.height}px` }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
    >
      <CashflowLineDrawing />
      <span
        aria-hidden="true"
        class={SLOTS.zero()}
        data-cashflow-zero=""
        style={{ transform: `translateY(${first.zero}px)` }}
      >
        <span class={SLOTS.zeroLabel()}>{words.zeroText()}</span>
      </span>
      {axis().hasToday && (
        <span class={SLOTS.today()} data-cashflow-today="" style={{ transform: first.today }} />
      )}
      <For each={month.items()} by={(item) => item.id}>
        {(item) => {
          const { id } = untrack(item);
          // Reads the date, so that the stem of a resumed page is ours when the cdk begins.
          return (
            <span
              class={SLOTS.stem()}
              data-cashflow-stem={(dateOfItem(id), id)}
              style={first.placeOf(untrack(item)).stem}
            />
          );
        }}
      </For>
      <div
        class={SLOTS.plot()}
        data-scrub-plot=""
        style={{ height: `${FIELD.bottom}px` }}
        onPointerLeave={(event) => attach()?.hover(event)}
        onPointerMove={(event) => attach()?.hover(event)}
      >
        <span class={SLOTS.mark()} data-scrub-mark="from">
          <span class={SLOTS.dot()} data-scrub-dot="" />
        </span>
        <span class={SLOTS.mark()} data-scrub-mark="to">
          <span class={SLOTS.dot()} data-scrub-dot="" />
        </span>
        <input
          type="range"
          aria-label={words.label("line")}
          class={SLOTS.input()}
          data-scrub-input=""
          max={axis().width / DAY_WIDTH}
          min={0}
          step={1}
          value={0}
          onBlur={() => attach()?.blur()}
          onInput={() => attach()?.input()}
        />
      </div>
      {local.children ?? (
        <>
          <CashflowLineItems />
          <CashflowLineTicks />
          <CashflowLineTip />
        </>
      )}
    </div>
  );
};
