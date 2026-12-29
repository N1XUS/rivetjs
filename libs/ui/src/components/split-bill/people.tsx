import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import type { SplitBillPerson } from "./bill-props.ts";
import { useBill } from "./context.ts";
import { SplitBillPersonRow } from "./person.tsx";

const SLOTS = splitBillVariants();

/** The props of the list of people. */
export interface SplitBillPeopleProps extends ElementProps<"div"> {
  /** One row. A field or a button of yours stands beside the `Person`: `<><SplitBill.Person person={person()} /><input /></>`. @default Person */
  children?: (person: () => SplitBillPerson) => Content;
}

/** Everybody who can take part, each with what they pay. */
export const SplitBillPeople = (props: SplitBillPeopleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { people, words } = useBill("SplitBill.People");
  return (
    <div
      aria-label={words("people")}
      data-slot="split-bill-people"
      role="group"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.people, local.class)}
    >
      <For each={people()} by={(person) => person.id}>
        {(person) => (local.children ? local.children(person) : <SplitBillPersonRow person={person()} />)}
      </For>
    </div>
  );
};
