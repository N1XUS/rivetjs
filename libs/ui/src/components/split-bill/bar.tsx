import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import type { SplitBillPerson } from "./bill-props.ts";
import { useBill } from "./context.ts";

const SLOTS = splitBillVariants();

/** The props of the bar. */
export interface SplitBillBarProps extends ElementProps<"div"> {
  /** What stands in the circle of a person. @default the picture, or the first letter of the name */
  children?: (person: () => SplitBillPerson) => Content;
}

/** The parts, and the lines between them. */
export const SplitBillBar = (props: SplitBillBarProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "onKeyDown", "onPointerDown", "ref"]);
  const { attach, bill, colorOf, firstOf, people } = useBill("SplitBill.Bar");
  /** Marks who takes part. Live, so that `attach` wakes these rows too: one that wakes later would write the bar of the server again. */
  const isIn = (id: string): "" | undefined => (bill.isIn(id) ? "" : undefined);
  return (
    <div
      data-slot="split-bill-bar"
      {...rest}
      ref={local.ref}
      class={composeSlotClassName(SLOTS.bar, local.class)}
      data-split-bar=""
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
      onPointerDown={(event) => {
        if (appFirst(local.onPointerDown, event)) attach()?.press(event);
      }}
    >
      <For each={people()} by={(person) => person.id}>
        {(person) => {
          const { id } = untrack(person);
          const first = firstOf(id);
          return (
            <>
              <span
                class={SLOTS.part()}
                data-in={isIn(id)}
                data-split-part={id}
                style={{ ...first.part, "--split-bill-color": untrack(() => colorOf(person())) }}
              >
                <span class={SLOTS.fill()} data-split-fill="" style={first.fill} />
              </span>
              <span
                aria-hidden="true"
                class={SLOTS.photo()}
                data-split-photo={id}
                style={{ ...first.photo, "--split-bill-color": untrack(() => colorOf(person())) }}
              >
                {local.children ? local.children(person) : <PersonFace person={person()} />}
              </span>
            </>
          );
        }}
      </For>
      <For each={people().slice(1)} by={(person) => person.id}>
        {(person) => {
          const { id } = untrack(person);
          const first = firstOf(id);
          return (
            <span
              aria-label={first.label}
              aria-orientation="horizontal"
              aria-valuemax={first.max}
              aria-valuemin={0}
              aria-valuenow={first.now}
              aria-valuetext={first.text}
              class={SLOTS.handle()}
              data-in={isIn(id)}
              data-slot="split-bill-handle"
              data-split-handle={id}
              inert={!first.isOn}
              role="slider"
              style={first.line}
              tabIndex={first.isOn ? 0 : -1}
            >
              <span class={SLOTS.grip()} />
            </span>
          );
        }}
      </For>
    </div>
  );
};

/** The props of the circle of a person. */
interface PersonFaceProps {
  /** Whose picture or letter it is. */
  person: SplitBillPerson;
}

/** What stands in the circle of a person: the picture, or the first letter of the name. */
const PersonFace = (props: PersonFaceProps): JSX.Element => (
  <>
    {props.person.image ? (
      <img alt="" class={SLOTS.picture()} draggable={false} src={props.person.image} />
    ) : (
      <span class={SLOTS.initials()}>{[...props.person.name][0]}</span>
    )}
  </>
);
