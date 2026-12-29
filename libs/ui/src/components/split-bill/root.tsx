import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { chartColors } from "../../utils/chart-colors.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { SplitBillBar } from "./bar.tsx";
import { createBillDriver } from "./bill-driver.tsx";
import type { SplitBillOwnProps } from "./bill-props.ts";
import { createBillValue } from "./bill-value.tsx";
import { createBillWords } from "./bill-words.ts";
import { SplitBillContext } from "./context.ts";
import type { SplitBillContextValue } from "./context.ts";
import { drawFirst } from "./first-picture.ts";
import { SplitBillFooter } from "./footer.tsx";
import { SplitBillHead } from "./head.tsx";
import { SplitBillPeople } from "./people.tsx";

const SLOTS = splitBillVariants();

/** What an app passes to `SplitBill`: what there is to pay, who pays it, and what it hears. */
export interface SplitBillRootProps
  extends Omit<ElementProps<"div">, "label" | "onChange">, SplitBillOwnProps {
  /** What the bill is for, beside the total. */
  label?: Content;
  /** The layout, from the parts. @default Head, Bar, People and Footer */
  children?: Content;
}

/** A bill as one bar, cut between those who pay. */
export const SplitBillRoot = (props: SplitBillRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "currency",
    "defaultValue",
    "isDisabled",
    "isSilent",
    "label",
    "labels",
    "locale",
    "onChange",
    "onChangeEnd",
    "people",
    "ref",
    "step",
    "total",
    "value",
  ]);
  const root = createRef<HTMLDivElement>();
  const texts = createBillWords(local, useLocale().locale);
  const value = createBillValue(local);
  const { attach, destroy, followProps, said, showValue, state } = createBillDriver(
    local,
    root,
    value,
    texts,
  );
  clientEffect(showValue, { when: "interaction" });
  clientEffect(followProps, { when: "interaction" });
  onCleanup(destroy);

  const context: SplitBillContextValue = {
    bill: state,
    words: texts.words,
    money: texts.money,
    label: () => local.label,
    people: () => local.people,
    colorOf: chartColors(() => untrack(() => local.people)),
    isDisabled: () => local.isDisabled,
    firstTotal: untrack(() => texts.money(local.total)),
    firstOf: untrack(() => drawFirst(local, value.first(), texts)),
    attach,
  };
  return (
    <div
      data-slot="split-bill"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={splitBillVariants().base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-split-bill=""
    >
      <Provider token={SplitBillContext} value={context}>
        {local.children === undefined ? (
          <>
            <SplitBillHead />
            <SplitBillBar />
            <SplitBillPeople />
            <SplitBillFooter />
          </>
        ) : (
          local.children
        )}
      </Provider>
      <span class={SLOTS.hidden()} data-slot="split-bill-status" role="status">
        {said()}
      </span>
    </div>
  );
};
