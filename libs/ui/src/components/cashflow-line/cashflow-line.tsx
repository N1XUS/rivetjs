// CashflowLine: does the money last until payday? Bills stand on the line of a month and are dragged to another day.
// Spec: docs/design/specs/2026-12-24-finance-components-design.md.
// - Behaviour is `attachCashflowLine` of `@rivetjs/cdk/cashflow-line`; this file is markup, dates and words.
// - The server draws the same line. It does not know the width: which bills stand above others is worked out for three widths and
//   chosen by a container query until the cdk takes over.
import { attachCashflowLine, cashflowLevels, cashflowPlan, cashflowShape, dateOf, DAY_WIDTH, dayOf, FIELD, WIDTHS } from "@rivetjs/cdk/cashflow-line";
import type { CashflowLineController, CashflowPlan } from "@rivetjs/cdk/cashflow-line";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { formatMoney } from "@rivetjs/cdk/money";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { clientEffect, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { cashflowLineVariants } from "../../../styles/src/components/cashflow-line/index.ts";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = cashflowLineVariants();

interface CashflowItem {
  id: string;
  name: string;
  /** Money in is positive, a bill is negative. In the smallest unit. */
  amount: number;
  /** ISO date: `"2026-12-15"`. */
  date: string;
  /** Anything of 18 px: `<Icon icon={House} />`. @default the first letter of the name */
  icon?: Content;
  /** It cannot be moved: a salary. */
  isFixed?: boolean;
}

interface CashflowLineLabels {
  /** The money is enough. `day` is the last one shown. */
  enough: (day: string) => string;
  /** It is not. */
  out: (day: string) => string;
  /** Below: the day with the least money. */
  lowest: (amount: string, day: string) => string;
  today: string;
  /** Name of the control that reads the line day by day. */
  line: string;
  /** Name of a bill. */
  item: (name: string, amount: string) => string;
}

const LABELS: CashflowLineLabels = {
  enough: (day) => `You make it to ${day}`,
  out: (day) => `You run out on ${day}`,
  lowest: (amount, day) => `Lowest on ${day}: ${amount}`,
  today: "Today",
  line: "Balance by day",
  item: (name, amount) => `${name}, ${amount}`,
};

interface CashflowLineRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref"> {
  /** The first day shown, as an ISO date. */
  start: string;
  /** How many days are shown. @default 31 */
  days?: number;
  /** ISO date. What is on this day or before only counts, it does not stand on the line. */
  today: string;
  /** What there is before the first day, in the smallest unit. */
  balance: number;
  /** What an ordinary day costs, in the smallest unit. @default 0 */
  daily?: number;
  /** Bills and pay. Which ones there are is read once; another date or amount is shown. */
  items: readonly CashflowItem[];
  /** A bill was let go on another day, or moved with a key. */
  onMove?: (id: string, date: string) => void;
  /** ISO 4217 code. @default "USD" */
  currency?: string;
  /** Language of numbers and dates. @default the nearest I18nProvider */
  locale?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<CashflowLineLabels>;
  class?: string;
}

const CashflowLineRoot = (props: CashflowLineRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "balance",
    "class",
    "currency",
    "daily",
    "days",
    "isDisabled",
    "isSilent",
    "items",
    "labels",
    "locale",
    "onMove",
    "start",
    "today",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const words = <K extends keyof CashflowLineLabels>(key: K): CashflowLineLabels[K] => local.labels?.[key] ?? LABELS[key];
  const locale = (): string => local.locale ?? near;
  const money = (amount: number): string => formatMoney(amount, { currency: local.currency ?? "USD", locale: locale() });
  const count = (): number => local.days ?? 31;
  // Days have no time zone: both sides say the same.
  const dayText = (day: number): string =>
    cachedIntl(Intl.DateTimeFormat, locale(), { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(`${dateOf(day)}T00:00:00Z`));
  const tickText = (day: number): string =>
    cachedIntl(Intl.DateTimeFormat, locale(), { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${dateOf(day)}T00:00:00Z`));
  const moves = () => local.items.map(({ id, amount, date, isFixed }) => ({ id, amount, day: dayOf(date), isFixed }));

  const planOf = (): CashflowPlan =>
    cashflowPlan({ first: dayOf(local.start), count: count(), today: dayOf(local.today), balance: local.balance, daily: local.daily, moves: moves() });
  const start = untrack(planOf);
  /** What the words above are about. */
  const plan = signal<CashflowPlan>(start);
  const headline = (): string => {
    const { outOn } = plan();
    return outOn === undefined ? words("enough")(dayText(dayOf(local.start) + count() - 1)) : words("out")(dayText(outOn));
  };
  const lowest = (): string => words("lowest")(money(plan().lowest.balance), dayText(plan().lowest.day));
  const describe = (day: number, { outOn }: CashflowPlan): string => (outOn === undefined ? dayText(day) : `${dayText(day)}. ${words("out")(dayText(outOn))}`);

  let line: CashflowLineController | undefined;
  const attach = (): CashflowLineController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (line ??= attachCashflowLine(element, {
        get first() {
          return untrack(() => dayOf(local.start));
        },
        get count() {
          return untrack(count);
        },
        get today() {
          return untrack(() => dayOf(local.today));
        },
        get balance() {
          return untrack(() => local.balance);
        },
        get daily() {
          return untrack(() => local.daily);
        },
        get items() {
          return untrack(moves);
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        format: (amount) => untrack(() => money(amount)),
        formatDay: (day) => untrack(() => dayText(day)),
        describe: (id, day, next) =>
          untrack(() => {
            const item = local.items.find((one) => one.id === id)!;
            // A bill that stays has no value, only a name.
            return item.isFixed ? `${words("item")(item.name, money(item.amount))}, ${dayText(day)}` : describe(day, next);
          }),
        onPlan: (next) => plan.set(next),
        onMove: (id, day) => local.onMove?.(id, dateOf(day)),
      }));
    });
  const frame = (): string =>
    [
      local.start,
      count(),
      local.today,
      local.balance,
      local.daily,
      local.currency,
      locale(),
      ...moves().map(({ id, amount, day }) => `${id} ${amount} ${day}`),
    ].join();
  let shape = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      if (shape !== next) attach()?.refresh();
      shape = next;
    },
    { when: "interaction" },
  );
  onCleanup(() => line?.destroy());

  const drawn = untrack(() => {
    const first = dayOf(local.start);
    const today = dayOf(local.today);
    const last = Math.max(1, count() - 1);
    const picture = cashflowShape(start.balances);
    const all = moves();
    const levels = WIDTHS.map((width) =>
      cashflowLevels(
        all.filter(({ day }) => day > today),
        count(),
        width,
      ),
    );
    const at = (day: number): string => `${(((day - first) / last) * 100).toFixed(3)}cqi`;
    const zero = Number(picture.zero.toFixed(1));
    const past = Math.min(last, Math.max(0, today - first)) * DAY_WIDTH;
    const ticks = Array.from({ length: count() }, (_, i) => first + i).filter((day) => (day - today) % 7 === 0);
    return {
      ...picture,
      zero,
      width: last * DAY_WIDTH,
      past,
      ticks: ticks.map((day) => ({ text: day === today ? words("today") : tickText(day), isToday: day === today, x: at(day) })),
      today: today >= first && today < first + count() ? `translate(${at(today)}, ${picture.y(start.balances[today - first]!).toFixed(1)}px)` : undefined,
      items: local.items
        .map((item) => ({ ...item, day: dayOf(item.date) }))
        .filter((item) => item.day > today && item.day < first + count())
        .map((item) => {
          const isMovable = !item.isFixed;
          const vars = Object.fromEntries(levels.map((level, i) => [`--cashflow-line-level-${i}`, String(level[item.id] ?? 0)]));
          return {
            ...item,
            isMovable,
            label: isMovable ? words("item")(item.name, money(item.amount)) : `${words("item")(item.name, money(item.amount))}, ${dayText(item.day)}`,
            text: isMovable ? describe(item.day, start) : undefined,
            min: isMovable ? today + 1 : undefined,
            max: isMovable ? first + last : undefined,
            place: { ...vars, transform: `translate(calc(${at(item.day)} - 50%), calc(var(--cashflow-line-y) * 1px - 50%))` },
            stem: {
              ...vars,
              "--cashflow-line-top": (picture.y(start.balances[item.day - first]!) + 8).toFixed(1),
              transform: `translate(calc(${at(item.day)} - 50%), calc(min(var(--cashflow-line-y) - 18, var(--cashflow-line-top)) * 1px)) scaleY(max(0, var(--cashflow-line-y) - 18 - var(--cashflow-line-top)))`,
            },
          };
        }),
    };
  });
  const above = (x: number, width: number) => ({ x, y: -50, width, height: drawn.zero + 50, viewBox: `${x} -50 ${width} ${drawn.zero + 50}` });
  return (
    <div
      {...rest}
      ref={root}
      class={cashflowLineVariants().base({ class: local.class })}
      data-cashflow-line=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-out={plan().outOn === undefined ? undefined : "true"}
      data-slot="cashflow-line"
      style={{ "--cashflow-line-lane": String(FIELD.lane), "--cashflow-line-step": String(FIELD.level) }}
    >
      <div class={SLOTS.head()} data-slot="cashflow-line-head">
        <p class={SLOTS.headline()} data-slot="cashflow-line-headline">
          <TextSwapRoot>{headline()}</TextSwapRoot>
        </p>
        <p class={SLOTS.lowest()} data-slot="cashflow-line-lowest">
          {lowest()}
        </p>
      </div>
      <div
        class={SLOTS.field()}
        data-cashflow-field=""
        data-slot="cashflow-line-field"
        style={{ height: `${FIELD.height}px` }}
        onKeyDown={(event) => attach()?.key(event)}
        onPointerDown={(event) => attach()?.press(event)}
      >
        <svg aria-hidden="true" class={SLOTS.drawing()} preserveAspectRatio="none" viewBox={`0 0 ${drawn.width} ${FIELD.height}`}>
          <svg {...above(0, drawn.past)} data-cashflow-above="">
            <path class={SLOTS.past()} d={drawn.line} data-cashflow-line-path="" />
          </svg>
          <svg {...above(drawn.past, drawn.width - drawn.past)} data-cashflow-above="">
            <path class={SLOTS.line()} d={drawn.line} data-cashflow-line-path="" />
          </svg>
          <svg
            data-cashflow-below=""
            height={FIELD.height - drawn.zero}
            viewBox={`0 ${drawn.zero} ${drawn.width} ${FIELD.height - drawn.zero}`}
            width={drawn.width}
            x={0}
            y={drawn.zero}
          >
            <path class={SLOTS.hole()} d={drawn.area} data-cashflow-area="" />
            <path class={SLOTS.under()} d={drawn.line} data-cashflow-line-path="" />
          </svg>
        </svg>
        <span aria-hidden="true" class={SLOTS.zero()} data-cashflow-zero="" style={{ transform: `translateY(${drawn.zero}px)` }}>
          <span class={SLOTS.zeroLabel()}>{formatMoney(0, { currency: local.currency ?? "USD", locale: locale(), trimZeros: true })}</span>
        </span>
        {drawn.today !== undefined && <span class={SLOTS.today()} data-cashflow-today="" style={{ transform: drawn.today }} />}
        {drawn.items.map((item) => (
          <span class={SLOTS.stem()} data-cashflow-stem={item.id} style={item.stem} />
        ))}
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
            aria-label={words("line")}
            class={SLOTS.input()}
            max={count() - 1}
            min={0}
            step={1}
            value={0}
            onBlur={() => attach()?.blur()}
            onInput={() => attach()?.input()}
          />
        </div>
        {drawn.items.map((item) => (
          <span
            aria-label={item.label}
            aria-valuemax={item.max}
            aria-valuemin={item.min}
            aria-valuenow={item.isMovable ? item.day : undefined}
            aria-valuetext={item.text}
            class={SLOTS.item()}
            data-cashflow-item={item.id}
            data-income={item.amount > 0 ? "" : undefined}
            data-slot="cashflow-line-item"
            role={item.isMovable ? "slider" : "img"}
            style={item.place}
            tabIndex={item.isMovable && !local.isDisabled ? 0 : undefined}
          >
            <span aria-hidden="true" class={SLOTS.coin()}>
              {item.icon ?? item.name.slice(0, 1)}
            </span>
          </span>
        ))}
        {drawn.ticks.map((tick) => (
          <span class={SLOTS.tick()} data-today={tick.isToday ? "" : undefined} style={{ "--cashflow-line-x": tick.x }}>
            {tick.text}
          </span>
        ))}
        <span aria-hidden="true" class={SLOTS.tip()} data-cashflow-tip="">
          <span class={SLOTS.tipTitle()} data-cashflow-tip-title="" />
          <span class={SLOTS.tipText()} data-cashflow-tip-text="" />
        </span>
      </div>
    </div>
  );
};

export { CashflowLineRoot };
export type { CashflowItem, CashflowLineLabels, CashflowLineRootProps };
