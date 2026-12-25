// MoneyPots: savings as glasses; a drop of money is pulled out of one and falls into another.
// Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachMoneyPots` of `@rivetjs/cdk/money-pots`; this file is markup, words and the size of a drop.
// - After the first press the cdk writes amounts, levels and the state of the pots; the server renders them with the same functions.
import { useLocale } from "@rivetjs/cdk/i18n";
import { decimalSign, formatMoney } from "@rivetjs/cdk/money";
import { attachMoneyPots, potLevel } from "@rivetjs/cdk/money-pots";
import type { MoneyPotsController, MoneyPotsEvent } from "@rivetjs/cdk/money-pots";
import { Icon } from "@rivetjs/kit/icon";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check } from "lucide";

import { moneyPotsVariants } from "../../../styles/src/components/money-pots/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = moneyPotsVariants();
const COLORS = 6;

interface MoneyPot {
  id: string;
  name: string;
  /** What is in it, in the smallest unit (`64000` for €640.00). */
  amount: number;
  /** What it should hold, in the smallest unit. */
  goal?: number;
  /** Any CSS colour. @default the chart colours, one after the other */
  color?: string;
}

interface MoneyPotsLabels {
  /** Name of the group of pots. */
  pots: string;
  /** Name of the group of amounts. */
  drops: string;
  /** Stands above the pots until something happens. */
  hint: string;
  /** Below an amount. */
  goal: (goal: string) => string;
  /** The words of a pot for somebody who does not see it. */
  pot: (name: string, amount: string, goal: string | undefined) => string;
  lifted: (name: string, amount: string) => string;
  moved: (from: string, to: string, amount: string) => string;
  returned: (name: string, amount: string) => string;
  empty: (name: string) => string;
  failed: (from: string, to: string, amount: string) => string;
}

const LABELS: MoneyPotsLabels = {
  pots: "Pots",
  drops: "Size of a drop",
  hint: "Drag a drop, or press two pots",
  goal: (goal) => `of ${goal}`,
  pot: (name, amount, goal) => (goal ? `${name}, ${amount} of ${goal}` : `${name}, ${amount}`),
  lifted: (name, amount) => `${amount} from ${name}. Where to?`,
  moved: (from, to, amount) => `${amount} from ${from} to ${to}`,
  returned: (name, amount) => `${amount} back in ${name}`,
  empty: (name) => `${name} is empty`,
  failed: (from, _to, amount) => `That did not work. ${amount} is back in ${from}`,
};

interface MoneyPotsRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The pots in their order. Names, colours and which ones there are: read once. Another amount or goal is shown. */
  pots: readonly MoneyPot[];
  /** How much one drop can take, in the smallest unit. One entry: nothing to choose. @default [2000, 5000, 10000] */
  amounts?: readonly number[];
  /** The chosen one at the start. @default the middle one */
  defaultAmount?: number;
  /** Moves the money. Return a promise and the pots wait for it; when it fails the drop flies back. */
  onMove?: (from: string, to: string, amount: number) => unknown;
  /** ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of the numbers. @default the nearest I18nProvider */
  locale?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<MoneyPotsLabels>;
  class?: string;
}

const MoneyPotsRoot = (props: MoneyPotsRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["amounts", "class", "currency", "defaultAmount", "isDisabled", "isSilent", "labels", "locale", "onMove", "pots"]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const first = untrack(() => local.pots);
  const names = new Map(first.map((pot) => [pot.id, pot.name]));
  const words = <K extends keyof MoneyPotsLabels>(key: K): MoneyPotsLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const money = (amount: number): string => formatMoney(amount, { currency: local.currency ?? "USD", locale: locale(), trimZeros: true });
  const amounts = untrack(() => local.amounts ?? [2000, 5000, 10000]);
  const drop = signal(untrack(() => local.defaultAmount ?? amounts[Math.floor((amounts.length - 1) / 2)] ?? 0));
  const said = signal("");

  const describe = (id: string, amount: number): string => {
    const goal = local.pots.find((pot) => pot.id === id)?.goal;
    return words("pot")(names.get(id) ?? "", money(amount), goal === undefined ? undefined : money(goal));
  };
  const tell = (event: MoneyPotsEvent): void => {
    const name = names.get(event.from) ?? "";
    said.set(
      untrack(() => {
        if (event.type === "refuse") return words("empty")(name);
        const amount = money(event.amount);
        if (event.type === "lift") return words("lifted")(name, amount);
        if (event.type === "return") return words("returned")(name, amount);
        return words(event.type === "move" ? "moved" : "failed")(name, names.get(event.to) ?? "", amount);
      }),
    );
  };
  let pots: MoneyPotsController | undefined;
  const attach = (): MoneyPotsController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (pots ??= attachMoneyPots(element, {
        get pots() {
          return untrack(() => local.pots);
        },
        get drop() {
          return untrack(drop);
        },
        get decimal() {
          return untrack(() => decimalSign(locale()));
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        format: (amount) => untrack(() => money(amount)),
        describe: (id, amount) => untrack(() => describe(id, amount)),
        onMove: (from, to, amount) => local.onMove?.(from, to, amount),
        onEvent: tell,
      }));
    });
  const frame = (): string => [local.currency, locale(), ...local.pots.map((pot) => `${pot.id} ${pot.amount} ${pot.goal}`)].join();
  let shape = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (shape !== next) attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => pots?.destroy());

  const all = first.reduce((sum, pot) => sum + pot.amount, 0);
  const start = untrack(() =>
    first.map((pot, i) => ({
      ...pot,
      color: pot.color ?? `var(--chart-${(i % COLORS) + 1})`,
      text: money(pot.amount),
      label: describe(pot.id, pot.amount),
      isDone: pot.goal !== undefined && pot.amount >= pot.goal,
      level: `${(potLevel(pot.amount, pot.goal ?? all) * 100).toFixed(2)}%`,
    })),
  );
  return (
    <div
      {...rest}
      ref={root}
      class={moneyPotsVariants().base({ class: local.class })}
      data-disabled={local.isDisabled ? "true" : undefined}
      data-money-pots=""
      data-slot="money-pots"
      onKeyDown={(event) => attach()?.key(event)}
    >
      <p class={SLOTS.hint()} data-slot="money-pots-hint">
        <TextSwapRoot>{said() || words("hint")}</TextSwapRoot>
      </p>
      <div
        aria-label={words("pots")}
        class={SLOTS.pots()}
        data-slot="money-pots-pots"
        role="group"
        onClick={(event) => attach()?.press(event)}
        onPointerDown={(event) => attach()?.press(event)}
      >
        {start.map((pot) => (
          <button
            type="button"
            aria-label={pot.label}
            aria-pressed="false"
            class={SLOTS.pot()}
            data-done={pot.isDone ? "" : undefined}
            data-pot={pot.id}
            data-slot="money-pots-pot"
            disabled={local.isDisabled}
          >
            <span class={SLOTS.tank()} data-pot-tank="" style={{ color: pot.color }}>
              <span class={SLOTS.water()} data-pot-water="" style={{ height: pot.level }} />
              <canvas class={SLOTS.canvas()} data-pot-canvas="" />
              {pot.goal !== undefined && <span class={SLOTS.goal()} />}
            </span>
            <span class={SLOTS.name()}>
              <span class={SLOTS.word()}>{pot.name}</span>
              <span class={SLOTS.check()}>
                <Icon icon={Check} />
              </span>
            </span>
            <span class={SLOTS.amount()} data-pot-amount="">
              {pot.text}
            </span>
            <span class={SLOTS.of()}>{pot.goal === undefined ? "" : words("goal")(money(pot.goal))}</span>
          </button>
        ))}
      </div>
      {amounts.length > 1 && (
        <div aria-label={words("drops")} class={SLOTS.drops()} data-slot="money-pots-drops" role="group">
          {amounts.map((amount) => (
            <button
              type="button"
              aria-pressed={drop() === amount ? "true" : "false"}
              class={SLOTS.size()}
              data-slot="money-pots-size"
              disabled={local.isDisabled}
              onClick={() => drop.set(amount)}
            >
              {money(amount)}
            </button>
          ))}
        </div>
      )}
      <span aria-hidden="true" class={SLOTS.drop()} data-pots-drop="">
        <span class={SLOTS.body()} data-pots-drop-body="">
          <span class={SLOTS.carried()} data-pots-drop-amount="" />
        </span>
      </span>
      <span class={SLOTS.hidden()} data-slot="money-pots-status" role="status">
        {said()}
      </span>
    </div>
  );
};

export { MoneyPotsRoot };
export type { MoneyPot, MoneyPotsLabels, MoneyPotsRootProps };
