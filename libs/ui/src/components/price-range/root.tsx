import { useLocale } from "@rivetjs/cdk/i18n";
import { formOf } from "@rivetjs/cdk/price-range";
import type { PriceForm, PriceRangeValue } from "@rivetjs/cdk/price-range";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { PriceRangeContext } from "./context.ts";
import type { PriceRangeContextValue, PriceRangeEnd } from "./context.ts";
import { createControllerOptions } from "./controller-options.ts";
import { createControls } from "./controls.ts";
import { PriceRangeFields } from "./fields.tsx";
import { FormValues } from "./form-values.tsx";
import { PriceRangeGraph } from "./graph.tsx";
import type { PriceRangeLabels } from "./labels.ts";
import type { DivProps } from "./props.ts";
import { createRangeDriver } from "./range-driver.ts";
import type { RangeDriver } from "./range-driver.ts";
import { createRangeState, readFirst } from "./range-state.ts";
import type { RangeProps } from "./range-state.ts";
import { createTexts } from "./texts.ts";

const SLOTS = priceRangeVariants();

/** What an app passes to `PriceRange` to describe the products and hear about changes. */
export interface PriceRangeRootProps extends Omit<DivProps, "onChange">, RangeProps {
  /** Called with every step a handle passes. */
  onChange?: (value: PriceRangeValue) => void;
  /** The finger has let go or a price was typed: the moment to load products. */
  onChangeEnd?: (value: PriceRangeValue) => void;
  /** Another number of products in the range, for a text of yours outside. Not called for the first one. */
  onCountChange?: (count: number) => void;
  /**
   * How the products are drawn. As `"dots"` each one is a product; with more than 24 in a column they are drawn as bars.
   *
   * @default "hills"
   */
  form?: PriceForm;
  /** ISO 4217 code of the currency. @default "USD" */
  currency?: string;
  /** Language the prices are written in. @default the nearest I18nProvider */
  locale?: string;
  /** Name of the lower price in a form. The form gets the smallest unit, and nothing for an open end. */
  fromName?: string;
  /** Name of the upper price in a form, sent the same way. */
  toName?: string;
  /** Keeps people from changing the range. */
  isDisabled?: boolean;
  /** Turns off the haptic ticks at the ends of the scale. */
  isSilent?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<PriceRangeLabels>;
  /** The parts, in a layout of yours. @default the fields and the graph */
  children?: Content;
}

/** Holds the range and connects the parts inside to the behaviour. */
export const PriceRangeRoot = (props: PriceRangeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "count",
    "counts",
    "currency",
    "defaultValue",
    "form",
    "fromName",
    "isDisabled",
    "isSilent",
    "labels",
    "locale",
    "max",
    "min",
    "onChange",
    "onChangeEnd",
    "onCountChange",
    "onFocusIn",
    "onFocusOut",
    "onInput",
    "onKeyDown",
    "ref",
    "step",
    "style",
    "toName",
    "value",
    "values",
  ]);
  const root = createRef<HTMLDivElement>();
  const state = createRangeState(local);
  const held = signal<PriceRangeEnd | "both" | null>(null);
  const texts = createTexts(local, useLocale().locale);
  /** The behaviour if it is there. It tells about the end of a change, so it is there by then. */
  const attached: RangeDriver["attached"] = () => driver.attached();
  const options = createControllerOptions({ ...texts, props: local, state, held, attached });
  const driver = createRangeDriver(root, options);
  const { controller, drive } = driver;

  /** Everything besides the range that is drawn or said. */
  const frame = (): unknown[] => [
    local.values,
    local.counts,
    ...Object.values(state.scale()),
    ...Object.values(texts.money()),
    local.form,
    local.count,
    local.isDisabled,
    texts.label("empty"),
    texts.label("show")(2),
  ];
  let lastFrame = untrack(frame);
  /** Draws and writes everything again when something besides the range is new. */
  const showFrame = (): void => {
    const next = frame();
    if (next.some((part, i) => part !== lastFrame[i])) drive((range) => range.refresh());
    lastFrame = next;
  };
  clientEffect(showFrame, { when: "interaction" });
  /** Shows a range that the app has set. */
  const showValue = (): void => {
    const next = state.value();
    drive((range) => range.show(next));
  };
  clientEffect(showValue, { when: "interaction" });
  onCleanup(driver.end);

  const context: PriceRangeContextValue = {
    ...texts,
    range: createControls({ ...texts, state, drive }),
    controller,
    connectGraph: driver.reconnect,
    scale: state.scale,
    shelf: state.shelf,
    form: () => local.form ?? "hills",
    held,
    isDisabled: () => local.isDisabled,
  };
  const first = untrack(() => readFirst(state));
  return (
    <div
      data-slot="price-range"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-empty={first.isEmpty ? "" : undefined}
      data-full={first.isFull ? "" : undefined}
      data-pieces={untrack(() => formOf(state.shelf(), context.form())) === "dots" ? "" : undefined}
      data-price-range=""
      style={{ ...keptStyle(root(), first.places), ...((local.style as object | undefined) ?? {}) }}
      onFocusIn={(event) => void (appFirst(local.onFocusIn, event) && controller()?.handle(event))}
      onFocusOut={(event) => void (appFirst(local.onFocusOut, event) && driver.attached()?.handle(event))}
      onInput={(event) => void (appFirst(local.onInput, event) && controller()?.handle(event))}
      onKeyDown={(event) => void (appFirst(local.onKeyDown, event) && controller()?.handle(event))}
    >
      <Provider token={PriceRangeContext} value={context}>
        {local.children ?? (
          <>
            <PriceRangeFields />
            <PriceRangeGraph />
          </>
        )}
      </Provider>
      <FormValues fromName={local.fromName} toName={local.toName} value={first.value} />
      <div role="status" class={SLOTS.status()} data-price-status="" data-slot="price-range-status" />
    </div>
  );
};
