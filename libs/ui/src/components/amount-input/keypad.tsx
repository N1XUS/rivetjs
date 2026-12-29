import { currencyDigits, decimalSign } from "@rivetjs/cdk/money";
import { Icon } from "@rivetjs/kit/icon";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { For, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Delete } from "lucide";

import { amountInputVariants } from "../../../styles/src/components/amount-input/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { useAmount, useLayoutPart } from "./context.ts";
import type { ButtonProps, DivProps } from "./props.ts";

const SLOTS = amountInputVariants();
const KEYS: readonly string[] = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "back"];
const KEYS_PER_ROW = 3;

/** The row a key stands in, for a key the app draws. */
const RowContext = createContext(0);

/** Props of the keypad under the number. */
export interface AmountInputKeypadProps extends DivProps {
  /** Three in a row. `"0"` to `"9"`, `"."`, `"back"`, several digits as `"00"`, and `""` for an empty place. @default 1 to 9, ".", 0, back */
  keys?: readonly string[];
  /** Draws a key: `(key) => <AmountInput.Key value={key}>…</AmountInput.Key>`, or a button of yours in an empty place. */
  children?: (key: string) => Content;
}

/** The keypad. A key counts when the finger lifts, and several fingers type at once. */
export const AmountInputKeypad = (props: AmountInputKeypadProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "keys", "onClick", "onPointerDown", "ref"]);
  const { controller } = useLayoutPart("AmountInput.Keypad");
  /** Draws one place of the keypad: a key of ours, one of the app, or nothing. */
  const draw = (key: string, i: number): Content => {
    const row = Math.floor(i / KEYS_PER_ROW);
    if (!local.children) return key ? <KeyInRow value={key} row={row} /> : <span />;
    return (
      <Provider token={RowContext} value={row}>
        {local.children(key)}
      </Provider>
    );
  };
  return (
    <div
      data-slot="amount-input-pad"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.pad, local.class)}
      data-amount-pad=""
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) controller()?.press(event);
      }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) controller()?.press(event);
      }}
    >
      <For each={local.keys ?? KEYS} by={(key, i) => `${key} ${i}`}>
        {(key, i) => draw(untrack(key), untrack(i))}
      </For>
    </div>
  );
};

/** Props of one key on the keypad. */
export interface AmountInputKeyProps extends Omit<ButtonProps, "value"> {
  /** What the key types: `"0"` to `"9"`, `"."`, `"back"`, or several digits. */
  value: string;
  /** What stands on the key. @default the digit, the decimal sign of the language, or an icon */
  children?: Content;
}

/** One key, for the function child of `Keypad`. */
export const AmountInputKey = (props: AmountInputKeyProps): JSX.Element => {
  const row = useContext(RowContext);
  return <KeyInRow {...props} row={row} />;
};

/** Props of a key that knows where it stands. */
interface KeyInRowProps extends AmountInputKeyProps {
  /** Counts from the top. The rows leave and come back one after the other. */
  row: number;
}

/** Draws the key itself, for our keypad and for keys of the app. */
const KeyInRow = (props: KeyInRowProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "disabled", "ref", "row", "style", "value"]);
  const { isDisabled, label, money } = useAmount("AmountInput.Key");
  const key = untrack(() => local.value);
  const isDelete = key === "back";
  const isDecimal = key === ".";
  /** Names a key that has no digit on it. */
  const name = (): string | undefined => {
    if (isDelete) return label("deleteKey");
    return isDecimal ? label("decimalKey") : undefined;
  };
  /** Draws what stands on the key when the app has nothing for it. */
  const face = (): Content => {
    if (isDelete) return <Icon icon={Delete} />;
    return isDecimal ? decimalSign(money().locale) : key;
  };
  return (
    <button
      type="button"
      aria-label={name()}
      data-slot="amount-input-key"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.key, local.class)}
      data-amount-key={key}
      disabled={isDisabled() || local.disabled || (isDecimal && currencyDigits(money().currency) === 0)}
      style={{ "--row": String(local.row), ...((local.style as object | undefined) ?? {}) }}
    >
      <span class={SLOTS.keyLabel()}>{local.children ?? face()}</span>
    </button>
  );
};
