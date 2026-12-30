import { Button } from "@rivetjs/cdk/button";
import type { ButtonProps } from "@rivetjs/cdk/button";
import { currencySymbol } from "@rivetjs/cdk/money";
import { endsOf, priceFieldDigits, priceFieldText } from "@rivetjs/cdk/price-range";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { priceRangeVariants } from "../../../styles/src/components/price-range/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useRange } from "./context.ts";
import type { PriceRangeEnd } from "./context.ts";
import { fieldFormat, fieldRoom, isSymbolFirst } from "./field-format.ts";
import type { DivProps, SpanProps } from "./props.ts";
import { inside } from "../../utils/inside.ts";

const SLOTS = priceRangeVariants();

/** Whether the fields inside have the room of the longest price from `Fields`. */
const FieldsContext = createContext(false);
/** The end that a field is for, which its input asks for. */
const EndContext = createContext<PriceRangeEnd | null>(null);

/** Props of the row with both fields. */
export interface PriceRangeFieldsProps extends DivProps {
  /** Fields of yours, in your layout. @default the two fields side by side and `ClearButton` */
  children?: Content;
}

/** Holds both fields, with the same room in each. */
export const PriceRangeFields = (props: PriceRangeFieldsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref", "style"]);
  const context = useRange("PriceRange.Fields");
  return (
    <div
      data-slot="price-range-fields"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.fields, local.class)}
      style={{ ...fieldRoom(context), ...(local.style as object | undefined) }}
    >
      <Provider token={FieldsContext} value={true}>
        {local.children ?? (
          <>
            <div class={SLOTS.pair()}>
              <PriceRangeField end="from" />
              <span aria-hidden="true" class={SLOTS.dash()} />
              <PriceRangeField end="to" />
            </div>
            <PriceRangeClearButton />
          </>
        )}
      </Provider>
    </div>
  );
};

/** Props of the field for one price. */
export interface PriceRangeFieldProps extends Omit<JSX.IntrinsicElements["label"], "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Whether it is the lowest price or the highest. */
  end: PriceRangeEnd;
  /** What stands in the field, around the input. @default Symbol and Input */
  children?: Content;
}

/** One price. It may stand anywhere in `PriceRange`, not only in `Fields`. */
export const PriceRangeField = (props: PriceRangeFieldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "end", "ref", "style"]);
  const context = useRange("PriceRange.Field");
  const hasRoom = useContext(FieldsContext);
  return (
    <label
      data-slot="price-range-field"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.field, local.class)}
      data-side={isSymbolFirst(context.money()) ? "start" : "end"}
      style={hasRoom ? local.style : { ...fieldRoom(context), ...(local.style as object | undefined) }}
    >
      <Provider token={EndContext} value={untrack(() => local.end)}>
        {local.children ?? (
          <>
            <PriceRangeSymbol />
            <PriceRangeInput />
          </>
        )}
      </Provider>
    </label>
  );
};

/** Props of the sign of the currency in a field. */
export interface PriceRangeSymbolProps extends SpanProps {
  /** A sign of yours, or an icon. @default the sign of the currency */
  children?: Content;
}

/** Shows the sign of the currency beside the number. */
export const PriceRangeSymbol = (props: PriceRangeSymbolProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { money } = useRange("PriceRange.Symbol");
  return (
    <span
      aria-hidden="true"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.symbol, local.class)}
    >
      {local.children ?? currencySymbol(money())}
    </span>
  );
};

/** What is typed belongs to the range: no `value`, no `children`. */
export interface PriceRangeInputProps extends Omit<
  JSX.IntrinsicElements["input"],
  "class" | "children" | "type" | "value"
> {
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The input in a field. It shows its price, and takes a typed one. */
export const PriceRangeInput = (props: PriceRangeInputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "disabled", "ref"]);
  const context = useRange("PriceRange.Input");
  const end = inside(useContext(EndContext), "PriceRange.Input", "PriceRange.Field");
  const { isDisabled, label, money, range, scale } = context;
  const first = untrack(() => {
    const price = endsOf(range.value(), scale())[end === "from" ? 0 : 1];
    return priceFieldText(end, price, fieldFormat(context));
  });
  return (
    <input
      type="text"
      aria-label={label(end)}
      autoComplete="off"
      data-slot="price-range-input"
      enterKeyHint="done"
      inputMode={priceFieldDigits({ step: scale().step, currency: money().currency }) ? "decimal" : "numeric"}
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.input, local.class)}
      data-price-field={end}
      data-rk="Enter Escape ArrowUp ArrowDown"
      disabled={isDisabled() || Boolean(local.disabled)}
      value={first}
    />
  );
};

/** Props of the button that opens both ends. */
export interface PriceRangeClearButtonProps extends Omit<ButtonProps, "class" | "children"> {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands on the button. @default `labels.any` */
  children?: Content;
}

/** Opens both ends, and is out of sight while they are open. */
export const PriceRangeClearButton = (props: PriceRangeClearButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onPress"]);
  const { isDisabled, label, range } = useRange("PriceRange.ClearButton");
  return (
    <Button
      data-slot="price-range-clear"
      {...rest}
      class={composeSlotClassName(SLOTS.clear, local.class)}
      data-price-clear=""
      isDisabled={isDisabled() || local.isDisabled}
      inert={untrack(range.isFull)}
      onPress={(event) => {
        local.onPress?.(event);
        range.clear();
      }}
    >
      {local.children ?? label("any")}
    </Button>
  );
};
