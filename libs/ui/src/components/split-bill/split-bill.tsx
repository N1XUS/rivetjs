// SplitBill: a bill as one bar, cut between those who pay. Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachSplitBill` of `@rivetjs/cdk/split-bill`; this file is markup, words and who holds the value.
// - After the first press the cdk writes amounts, places and the state of the lines; the server renders them from the first value with
//   the same functions.
import { useLocale } from "@rivetjs/cdk/i18n";
import { decimalSign, formatMoney, splitMinor } from "@rivetjs/cdk/money";
import { attachSplitBill, splitBillPose } from "@rivetjs/cdk/split-bill";
import type { SplitBillController, SplitBillValue } from "@rivetjs/cdk/split-bill";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { splitBillVariants } from "../../../styles/src/components/split-bill/index.ts";
import { splitLive } from "../../utils/live.tsx";

const SLOTS = splitBillVariants();

interface SplitBillPerson {
  id: string;
  name: string;
  /** Address of a picture. Without it the first letter of the name stands there. */
  image?: string;
  /** Any CSS colour. @default the chart colours, one after the other */
  color?: string;
}

interface SplitBillLabels {
  /** The button that makes all parts the same. */
  even: string;
  /** Name of the group of people. */
  people: string;
  /** Name of a line. */
  between: (before: string, after: string) => string;
  /** The last person was pressed. */
  last: string;
}

const LABELS: SplitBillLabels = {
  even: "Split evenly",
  people: "Who pays",
  between: (before, after) => `Between ${before} and ${after}`,
  last: "Somebody has to pay",
};

interface SplitBillRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> {
  /** What there is to pay, in the smallest unit (`8640` for €86.40). When it changes everybody keeps their part of it. */
  total: number;
  /** Everybody who can take part, in the order of the bar. Read once. */
  people: readonly SplitBillPerson[];
  /** What everybody pays, in the smallest unit, by id. Who does not take part is not in it. */
  value?: SplitBillValue | Signal<SplitBillValue> | (() => SplitBillValue);
  /** @default the same for everybody */
  defaultValue?: SplitBillValue;
  /** With every change, also while a finger moves a line, and when another `total` changes the parts. */
  onChange?: (value: SplitBillValue) => void;
  /** The finger let go, or a key or a button was pressed. */
  onChangeEnd?: (value: SplitBillValue) => void;
  /** The smallest step of a line, in the smallest unit. A key moves ten of them. @default 10 */
  step?: number;
  /** ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of the numbers. @default the nearest I18nProvider */
  locale?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<SplitBillLabels>;
  /** What the bill is for, beside the total. */
  label?: Content;
  /** Beside "Split evenly": a tip, a button that asks for the money. */
  children?: Content;
  class?: string;
}

/** The bar the server thinks of. It only decides how big the pictures are before the first touch. */
const SERVER_WIDTH = 320;
const COLORS = 6;

const SplitBillRoot = (props: SplitBillRootProps): JSX.Element => {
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
    "step",
    "total",
    "value",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const people = untrack(() => local.people);
  const names = new Map(people.map((person) => [person.id, person.name]));
  const words = <K extends keyof SplitBillLabels>(key: K): SplitBillLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const money = (amount: number): string => formatMoney(amount, { currency: local.currency ?? "USD", locale: locale() });
  const own = signal<SplitBillValue | undefined>(untrack(() => local.defaultValue));
  const value = (): SplitBillValue | undefined => {
    const given = local.value;
    return (typeof given === "function" ? given() : given) ?? own();
  };
  /** What a button did, for somebody who does not see it. */
  const said = signal("");

  let split: SplitBillController | undefined;
  const attach = (): SplitBillController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (split ??= attachSplitBill(
        element,
        {
          people: people.map((person) => person.id),
          get total() {
            return untrack(() => local.total);
          },
          get step() {
            return untrack(() => local.step);
          },
          get isDisabled() {
            return untrack(() => local.isDisabled);
          },
          get isSilent() {
            return untrack(() => local.isSilent);
          },
          get decimal() {
            return untrack(() => decimalSign(locale()));
          },
          format: (amount) => untrack(() => money(amount)),
          handleLabel: (before, after) => untrack(() => words("between")(names.get(before)!, names.get(after)!)),
          handleText: (before, beforeAmount, after, afterAmount) =>
            untrack(() => `${names.get(before)} ${money(beforeAmount)}, ${names.get(after)} ${money(afterAmount)}`),
          onChange(next) {
            untrack(() => {
              const given = local.value;
              if (given === undefined) own.set(next);
              else if (typeof given === "function" && "set" in given) given.set(next);
            });
            local.onChange?.(next);
          },
          onChangeEnd(next) {
            local.onChangeEnd?.(next);
          },
          onRefuse() {
            said.set(untrack(() => words("last")));
          },
        },
        value(),
      ));
    });
  /** A line says its own value. After a button everybody's part is said. */
  const tell = (): void => {
    said.set(
      untrack(() =>
        Object.entries(split?.value ?? {})
          .map(([id, amount]) => `${names.get(id)} ${money(amount)}`)
          .join(", "),
      ),
    );
  };
  clientEffect(
    () => {
      const next = value();
      if (next) attach()?.show(next);
    },
    { when: "interaction" },
  );
  const frame = (): string => [local.total, local.currency, locale(), local.isDisabled].join();
  let shape = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (shape !== next) {
        attach()?.refresh();
        tell();
      }
      shape = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => split?.destroy());

  const press = (event: MouseEvent): void => {
    if (!(event.target as Element).closest("[data-split-person]")) return;
    const last = untrack(said);
    said.set("");
    attach()?.press(event);
    if (untrack(said) === "") tell();
    // The same words twice would not be said again.
    else if (untrack(said) === last) said.set(`${last}.`);
  };

  const first = untrack(() => {
    const given = value();
    const isIn = people.map((person) => !given || given[person.id] !== undefined);
    const weights = people.map((person, i) => (given ? (given[person.id] ?? 0) : isIn[i] ? 1 : 0));
    const amounts = splitMinor(local.total, weights.some((weight) => weight > 0) ? weights : isIn.map((on) => (on ? 1 : 0)));
    const pose = splitBillPose(amounts, SERVER_WIDTH);
    let before = -1;
    return {
      total: money(local.total),
      people: people.map((person, i) => {
        const pair = before;
        if (isIn[i]) before = i;
        const isOn = isIn[i]! && pair >= 0 && !local.isDisabled;
        return {
          ...person,
          color: person.color ?? `var(--chart-${(i % COLORS) + 1})`,
          isIn: isIn[i]!,
          amount: money(amounts[i]!),
          part: pose.parts[i]!,
          fill: pose.fills[i]!,
          photo: pose.photos[i]!,
          handle: i > 0 && {
            isOn,
            style: { ...pose.handles[i]!, opacity: String(pose.handles[i]!.opacity) },
            label: pair < 0 ? undefined : words("between")(people[pair]!.name, person.name),
            text: pair < 0 ? undefined : `${people[pair]!.name} ${money(amounts[pair]!)}, ${person.name} ${money(amounts[i]!)}`,
            now: pair < 0 ? 0 : amounts[pair]!,
            max: pair < 0 ? 0 : amounts[pair]! + amounts[i]!,
          },
        };
      }),
    };
  });
  return (
    <div
      {...rest}
      ref={root}
      class={splitBillVariants().base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-slot="split-bill"
      data-split-bill=""
    >
      <div class={SLOTS.head()} data-slot="split-bill-head">
        <span class={SLOTS.title()}>{local.label}</span>
        <span class={SLOTS.total()} data-slot="split-bill-total" data-split-total="">
          {first.total}
        </span>
      </div>
      <div
        class={SLOTS.bar()}
        data-slot="split-bill-bar"
        data-split-bar=""
        onKeyDown={(event) => attach()?.key(event)}
        onPointerDown={(event) => attach()?.press(event)}
      >
        {first.people.map((person) => (
          <>
            <span class={SLOTS.part()} data-split-part={person.id} style={{ ...person.part, "--split-bill-color": person.color }}>
              <span class={SLOTS.fill()} style={person.fill} />
            </span>
            <span aria-hidden="true" class={SLOTS.photo()} data-split-photo={person.id} style={{ ...person.photo, "--split-bill-color": person.color }}>
              {person.image ? (
                <img alt="" class={SLOTS.picture()} draggable={false} src={person.image} />
              ) : (
                <span class={SLOTS.initials()}>{person.name.slice(0, 1)}</span>
              )}
            </span>
          </>
        ))}
        {first.people.map((person) =>
          person.handle ? (
            <span
              aria-label={person.handle.label}
              aria-orientation="horizontal"
              aria-valuemax={person.handle.max}
              aria-valuemin={0}
              aria-valuenow={person.handle.now}
              aria-valuetext={person.handle.text}
              class={SLOTS.handle()}
              data-slot="split-bill-handle"
              data-split-handle={person.id}
              inert={!person.handle.isOn}
              role="slider"
              style={person.handle.style}
              tabIndex={person.handle.isOn ? 0 : -1}
            >
              <span class={SLOTS.grip()} />
            </span>
          ) : null,
        )}
      </div>
      <div aria-label={words("people")} class={SLOTS.people()} data-slot="split-bill-people" role="group" onClick={press}>
        {first.people.map((person) => (
          <button
            type="button"
            aria-pressed={person.isIn ? "true" : "false"}
            class={SLOTS.person()}
            data-slot="split-bill-person"
            data-split-person={person.id}
            disabled={local.isDisabled}
            style={{ "--split-bill-color": person.color }}
          >
            <span aria-hidden="true" class={SLOTS.check()}>
              <Icon icon={Check} />
            </span>
            <span class={SLOTS.name()}>{person.name}</span>
            <span class={SLOTS.amount()} data-slot="split-bill-amount" data-split-amount="">
              {person.amount}
            </span>
          </button>
        ))}
      </div>
      <div class={SLOTS.footer()} data-slot="split-bill-footer">
        <button
          type="button"
          class={SLOTS.button()}
          data-slot="split-bill-even"
          disabled={local.isDisabled}
          onClick={() => {
            attach()?.even();
            tell();
          }}
        >
          {words("even")}
        </button>
        {local.children}
      </div>
      <span class={SLOTS.hidden()} data-slot="split-bill-status" role="status">
        {said()}
      </span>
    </div>
  );
};

export { SplitBillRoot };
export type { SplitBillLabels, SplitBillPerson, SplitBillRootProps, SplitBillValue };
