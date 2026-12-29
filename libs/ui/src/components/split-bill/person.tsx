import { Icon } from "@rivetjs/kit/icon";
import { createContext, untrack, useContext } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import type { SplitBillPerson } from "./bill-props.ts";
import { useBill } from "./context.ts";

const SLOTS = splitBillVariants();

/** What the function child of `Person` gets. */
export interface SplitBillPersonState {
  /** Names the person in `value`. */
  id: string;
  /** The name of the person, as the app gives it. */
  name: () => string;
  /** As it is written, `"$30.00"`. */
  amount: () => string;
  /** What this person pays, in the smallest unit. */
  value: () => number;
  /** Tells whether this person takes part. */
  isIn: () => boolean;
  /** Lets this person join or leave. */
  toggle: () => void;
  /** They pay this much, in the smallest unit, and the others share the rest as they shared before. */
  setAmount: (amount: number) => void;
  /** The check, the name and the amount as we draw them. */
  defaultChildren: () => Content;
}

const PersonContext = createContext<SplitBillPersonState | null>(null);

/** Gives a part the person it stands in, and names the part when there is none. */
const usePerson = (part: string): SplitBillPersonState => {
  const person = useContext(PersonContext);
  if (!person) throw new Error(`${part} outside SplitBill.Person`);
  return person;
};

/** The props of the button of one person. */
export interface SplitBillPersonProps extends ElementProps<"button"> {
  /** Who it is, from the function child of `People`. */
  person: SplitBillPerson;
  /** In the button. No fields and no other buttons: they stand beside it. @default PersonCheck, PersonName and PersonAmount */
  children?: PartChildren<SplitBillPersonState>;
}

/** A button: this person takes part, or does not. */
export const SplitBillPersonRow = (props: SplitBillPersonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "disabled",
    "onClick",
    "person",
    "ref",
    "style",
  ]);
  const { bill, colorOf, isDisabled, money } = useBill("SplitBill.Person");
  const { id } = untrack(() => local.person);
  const state: SplitBillPersonState = {
    id,
    name: () => local.person.name,
    amount: () => money(bill.amount(id)),
    value: () => bill.amount(id),
    isIn: () => bill.isIn(id),
    toggle: () => bill.toggle(id),
    setAmount: (amount) => bill.setAmount(id, amount),
    defaultChildren: () => (
      <>
        <SplitBillPersonCheck />
        <SplitBillPersonName />
        <SplitBillPersonAmount />
      </>
    ),
  };
  return (
    <button
      type="button"
      data-slot="split-bill-person"
      {...rest}
      ref={local.ref}
      aria-pressed={untrack(() => bill.isIn(id)) ? "true" : "false"}
      class={composeSlotClassName(SLOTS.person, local.class)}
      data-split-person={id}
      disabled={isDisabled() || local.disabled}
      style={{ "--split-bill-color": untrack(() => colorOf(local.person)), ...(local.style as object) }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) bill.toggle(id);
      }}
    >
      <Provider token={PersonContext} value={state}>
        {local.children === undefined ? state.defaultChildren() : renderChildren(local.children, state)}
      </Provider>
    </button>
  );
};

/** The props of the check. `children` replaces it, and goes away with whoever does not take part. */
export interface SplitBillPersonCheckProps extends PartProps<"span"> {}

/** Shows that somebody takes part. */
export const SplitBillPersonCheck = (props: SplitBillPersonCheckProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  usePerson("SplitBill.PersonCheck");
  return (
    <span aria-hidden="true" {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.check, local.class)}>
      {local.children ?? <Icon icon={Check} />}
    </span>
  );
};

/** The props of the name. `children` replaces it. */
export interface SplitBillPersonNameProps extends PartProps<"span"> {}

/** The name of somebody who can take part. */
export const SplitBillPersonName = (props: SplitBillPersonNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { name } = usePerson("SplitBill.PersonName");
  return (
    <span {...rest} ref={local.ref} class={composeSlotClassName(SLOTS.name, local.class)}>
      {local.children ?? name()}
    </span>
  );
};

/**
 * The props of the amount. The bill writes its digits: it takes no children. For a text of yours read `amount()` in the function child of
 * `Person`.
 */
export interface SplitBillPersonAmountProps extends ElementProps<"span"> {}

/** What somebody pays. The digits roll when it changes. */
export const SplitBillPersonAmount = (props: SplitBillPersonAmountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "ref"]);
  const { bill, money } = useBill("SplitBill.PersonAmount");
  const { id } = usePerson("SplitBill.PersonAmount");
  return (
    <span
      data-slot="split-bill-amount"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.amount, local.class)}
      data-split-amount=""
    >
      {untrack(() => money(bill.amount(id)))}
    </span>
  );
};
