// DeliveryPicker: a day, and a time or a place, on columns as high as the day is dear. Spec:
// docs/design/specs/2026-12-24-shop-components-design.md.
// - Behaviour is `attachDeliveryPicker` of `@rivetjs/cdk/delivery-picker`; this file is markup, words and who holds the choice.
// - Days and options are radio buttons of the browser, so arrow keys, forms and the first press of a cold page need no code.
// - What stands where comes from one function (`deliveryView`). The server renders its first result, the cdk writes the later ones.
import { useLocale } from "@rivetjs/cdk/i18n";
import { resumedId } from "@rivetjs/cdk/id";
import { decimalSign } from "@rivetjs/cdk/money";
import { attachDeliveryPicker, deliveryView, optionColumns, resolveDelivery } from "@rivetjs/cdk/delivery-picker";
import type {
  DeliveryDay,
  DeliveryOption,
  DeliveryPickerController,
  DeliveryPlan,
  DeliveryValue,
  DeliveryView,
  DeliveryWay,
  DeliveryWords,
} from "@rivetjs/cdk/delivery-picker";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, For, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { deliveryPickerVariants } from "../../../styles/src/components/delivery-picker/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { keptStyle } from "../../utils/kept-style.ts";
import { splitLive } from "../../utils/live.tsx";
import { SegmentItem, SegmentRoot } from "../segment/segment.tsx";

const SLOTS = deliveryPickerVariants();
/** More days than this scroll. */
const WEEK = 7;

type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children" | "ref" | "onChange"> & { class?: string; children?: Content };

interface DeliveryPickerLabels extends DeliveryWords {
  /** Names of the three groups, for a screen reader. */
  ways: string;
  days: string;
  options: string;
}

const LABELS: Omit<DeliveryPickerLabels, "freeDay"> = {
  ways: "Way of delivery",
  days: "Day",
  options: "Time or place",
  included: "Included",
  full: "Full",
  free: "Free",
  day: (date, price) => (price === null ? `${date}, no delivery` : `${date}, ${price}`),
  summary: (date, option) => (option ? `${date}, ${option}` : date),
  goalLeft: (amount) => `${amount} to free delivery`,
  goalReached: "Delivery is on us",
};

interface DeliveryPickerContextValue {
  attach?: () => DeliveryPickerController | undefined;
  words?: DeliveryPickerLabels;
  ways?: () => readonly DeliveryWay[];
  way?: () => string;
  view?: () => DeliveryView;
  /** Start of the names and ids of the fields. */
  id?: string;
  isDisabled?: () => boolean | undefined;
}

const DeliveryPickerContext = createContext<DeliveryPickerContextValue>({});
const useDeliveryPicker = (): Required<DeliveryPickerContextValue> => useContext(DeliveryPickerContext) as Required<DeliveryPickerContextValue>;

const indexes = (count: number): number[] => Array.from({ length: count }, (_, i) => i);

/* -------------------------------------------------------------------------------------------------
 * DeliveryPicker Root
 * -----------------------------------------------------------------------------------------------*/
interface DeliveryPickerRootProps extends DivProps {
  /** To the door, to a shop, to a locker: each with its days, their prices, and its times or places. */
  ways: readonly DeliveryWay[];
  /** What is chosen, an accessor or a two-way Signal. */
  value?: DeliveryValue | Signal<DeliveryValue> | (() => DeliveryValue);
  /** What is left out, or cannot be had any more, is replaced by the first that can. @default the first open day of the first way */
  defaultValue?: Partial<DeliveryValue>;
  /** With every day a finger passes, too. `price` is what the delivery costs then, in the smallest unit, with everything on top. */
  onChange?: (value: DeliveryValue, price: number) => void;
  /** The finger has let go, or something was pressed: the moment to ask a server. */
  onChangeEnd?: (value: DeliveryValue, price: number) => void;
  /** From this amount on the days cost nothing. */
  goal?: number;
  /** What counts towards the goal: the products in the bag. */
  spent?: number;
  /** The days cost nothing, whatever the goal says. */
  isFree?: boolean;
  /** ISO 4217 code of the prices. @default "USD" */
  currency?: string;
  /** @default the nearest I18nProvider */
  locale?: string;
  /** Start of the names in a form: `name.way`, `name.date`, `name.option`. */
  name?: string;
  isDisabled?: boolean;
  /** No ticks in the hand. */
  isSilent?: boolean;
  labels?: Partial<DeliveryPickerLabels>;
  /** @default all parts, the goal and the ways only when there is something to show */
  children?: Content;
}

const DeliveryPickerRoot = (props: DeliveryPickerRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "currency",
    "defaultValue",
    "goal",
    "isDisabled",
    "isFree",
    "isSilent",
    "labels",
    "locale",
    "name",
    "onChange",
    "onChangeEnd",
    "spent",
    "style",
    "value",
    "ways",
  ]);
  const near = useLocale().locale;
  const root = createRef<HTMLDivElement>();
  const id = resumedId();
  const own = signal<DeliveryValue | null>(untrack(() => resolveDelivery(local.ways, local.defaultValue)));
  const chosen = (): DeliveryValue | null => {
    const given = local.value;
    return given === undefined ? own() : typeof given === "function" ? given() : given;
  };
  const words: DeliveryPickerLabels = {
    get ways() {
      return local.labels?.ways ?? LABELS.ways;
    },
    get days() {
      return local.labels?.days ?? LABELS.days;
    },
    get options() {
      return local.labels?.options ?? LABELS.options;
    },
    get included() {
      return local.labels?.included ?? LABELS.included;
    },
    get full() {
      return local.labels?.full ?? LABELS.full;
    },
    get free() {
      return local.labels?.free ?? LABELS.free;
    },
    get freeDay() {
      return local.labels?.freeDay ?? local.labels?.free ?? LABELS.free;
    },
    get day() {
      return local.labels?.day ?? LABELS.day;
    },
    get summary() {
      return local.labels?.summary ?? LABELS.summary;
    },
    get goalLeft() {
      return local.labels?.goalLeft ?? LABELS.goalLeft;
    },
    get goalReached() {
      return local.labels?.goalReached ?? LABELS.goalReached;
    },
  };
  const plan = (): DeliveryPlan => ({
    ways: local.ways,
    isFree: local.isFree,
    goal: local.goal,
    spent: local.spent,
    currency: local.currency ?? "USD",
    locale: local.locale ?? near,
  });
  const view = (): DeliveryView => deliveryView(plan(), resolveDelivery(local.ways, chosen()), words);

  let picker: DeliveryPickerController | undefined;
  const attach = (): DeliveryPickerController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (picker ??= attachDeliveryPicker(element, {
        words,
        get ways() {
          return untrack(() => local.ways);
        },
        get isFree() {
          return untrack(() => local.isFree);
        },
        get goal() {
          return untrack(() => local.goal);
        },
        get spent() {
          return untrack(() => local.spent);
        },
        get currency() {
          return untrack(() => local.currency ?? "USD");
        },
        get locale() {
          return untrack(() => local.locale ?? near);
        },
        get value() {
          return untrack(chosen);
        },
        get decimal() {
          return decimalSign(untrack(() => local.locale ?? near));
        },
        get isDisabled() {
          return untrack(() => local.isDisabled);
        },
        get isSilent() {
          return untrack(() => local.isSilent);
        },
        onChange(next, price) {
          const given = untrack(() => local.value);
          own.set(next);
          if (typeof given === "function" && "set" in given) given.set(next);
          local.onChange?.(next, price);
        },
        onChangeEnd: (next, price) => local.onChangeEnd?.(next, price),
      }));
    });
  /** What the picture is made of, besides the choice. */
  const frame = (): unknown[] => [...Object.values(plan()), local.isDisabled, local.labels];
  let known = untrack(frame);
  clientEffect(
    () => {
      const next = frame();
      const controller = attach();
      if (next.some((part, i) => part !== known[i])) controller?.refresh();
      known = next;
    },
    { when: "interaction" },
  );
  clientEffect(
    () => {
      const next = chosen();
      attach()?.show(next);
    },
    { when: "interaction" },
  );
  onCleanup(() => picker?.destroy());

  const first = untrack(view);
  const [day, option] = [first.days.findIndex((each) => each.isChosen), first.options.findIndex((each) => each?.isChosen)];
  const columns = optionColumns(first.options.length);
  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-delivery-picker=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-even={first.isEven ? "" : undefined}
      data-free={first.isFree ? "" : undefined}
      data-no-option={option < 0 ? "" : undefined}
      data-none={day < 0 ? "" : undefined}
      data-slot="delivery-picker"
      style={{
        ...keptStyle(root(), {
          "--delivery-day": String(Math.max(0, day)),
          "--delivery-option-column": String(Math.max(0, option) % columns),
          "--delivery-option-row": String(Math.floor(Math.max(0, option) / columns)),
        }),
        ...((local.style as object | undefined) ?? {}),
      }}
      onChange={(event) => attach()?.handle(event)}
      onKeyDown={(event) => attach()?.handle(event)}
    >
      <Provider
        token={DeliveryPickerContext}
        value={{
          attach,
          words,
          view,
          id: local.name ?? id,
          ways: () => local.ways,
          way: () => resolveDelivery(local.ways, chosen())?.way ?? "",
          isDisabled: () => local.isDisabled,
        }}
      >
        {local.children ?? (
          <>
            {untrack(() => local.goal) === undefined ? null : <DeliveryPickerGoal />}
            {untrack(() => local.ways).length > 1 ? <DeliveryPickerWays /> : null}
            <DeliveryPickerDays />
            {first.options.length ? <DeliveryPickerOptions /> : null}
            <DeliveryPickerSummary />
          </>
        )}
      </Provider>
      {local.name ? <input type="hidden" data-delivery-value="" name={`${local.name}.way`} value={first.value?.way ?? ""} /> : null}
      <div role="status" class={SLOTS.status()} data-delivery-status="" data-slot="delivery-picker-status" />
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * DeliveryPicker Goal, Ways
 * -----------------------------------------------------------------------------------------------*/
interface DeliveryPickerGoalProps extends Omit<DivProps, "children"> {}

const DeliveryPickerGoal = (props: DeliveryPickerGoalProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { view } = useDeliveryPicker();
  const first = untrack(view);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.goal, local.class)} data-delivery-goal="" data-slot="delivery-picker-goal">
      <p dir="auto" class={SLOTS.goalText()} data-delivery-goal-text="">
        {first.goal}
      </p>
      <div aria-hidden="true" class={SLOTS.goalTrack()}>
        <div class={SLOTS.goalBar()} data-delivery-goal-bar="" style={{ "--share": String(first.goalShare) }} />
      </div>
    </div>
  );
};

interface DeliveryPickerWaysProps extends Omit<DivProps, "children"> {}

const DeliveryPickerWays = (props: DeliveryPickerWaysProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { attach, isDisabled, way, ways, words } = useDeliveryPicker();
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.ways, local.class)} data-slot="delivery-picker-ways">
      <SegmentRoot
        aria-label={words.ways}
        class={SLOTS.segment()}
        isDisabled={isDisabled()}
        selectedKey={way()}
        onSelectionChange={(key) => attach()?.chooseWay(String(key))}
      >
        <For each={ways()} by={(each) => each.id}>
          {(each) => (
            <SegmentItem class={SLOTS.way()} id={each().id}>
              {each().label}
            </SegmentItem>
          )}
        </For>
      </SegmentRoot>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * DeliveryPicker Days
 * -----------------------------------------------------------------------------------------------*/
interface DeliveryPickerDaysProps extends Omit<DivProps, "children"> {}

const DeliveryPickerDays = (props: DeliveryPickerDaysProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const { attach, id, isDisabled, view, words } = useDeliveryPicker();
  const count = (): number => view().days.length;
  return (
    <div
      role="radiogroup"
      aria-label={words.days}
      {...rest}
      class={composeSlotClassName(SLOTS.days, local.class)}
      data-delivery-days=""
      data-scrolls={count() > WEEK ? "" : undefined}
      data-slot="delivery-picker-days"
      style={{ "--delivery-days": String(count()), ...((local.style as object | undefined) ?? {}) }}
      onPointerDown={(event) => attach()?.press(event)}
    >
      <div class={SLOTS.track()}>
        <For each={indexes(count())} by={(i) => i}>
          {(index) => {
            const day = untrack(() => view().days[index()])!;
            return (
              <label
                class={SLOTS.day()}
                data-closed={day.isOpen ? undefined : ""}
                data-delivery-day=""
                data-free={day.isOpen && untrack(() => view().isFree) ? "" : undefined}
                data-slot="delivery-picker-day"
              >
                <input
                  type="radio"
                  aria-label={day.label}
                  autoComplete="off"
                  defaultChecked={day.isChosen}
                  class={SLOTS.radio()}
                  data-rk="ArrowLeft ArrowRight"
                  disabled={!day.isOpen || untrack(isDisabled)}
                  name={`${id}.date`}
                  value={day.date}
                />
                <span aria-hidden="true" class={SLOTS.well()}>
                  <span class={SLOTS.oldColumn()} data-delivery-old-column="" style={{ "--old-share": String(day.oldShare) }}>
                    <s class={SLOTS.price()} data-delivery-old="" data-shown={day.old ? "" : undefined}>
                      {day.old}
                    </s>
                  </span>
                  <span class={SLOTS.column()} data-delivery-column="" style={{ "--share": String(day.share) }}>
                    <span class={SLOTS.price()} data-delivery-price="">
                      {day.price}
                    </span>
                  </span>
                </span>
                <span aria-hidden="true" class={SLOTS.weekday()} data-delivery-weekday="">
                  {day.weekday}
                </span>
                <span aria-hidden="true" class={SLOTS.date()} data-delivery-number="">
                  {day.number}
                </span>
              </label>
            );
          }}
        </For>
        <span aria-hidden="true" class={SLOTS.lit()}>
          <span class={SLOTS.litWay()} data-delivery-circle="">
            <span class={SLOTS.circle()}>
              <span class={SLOTS.litDates()} data-delivery-lit="">
                <For each={indexes(count())} by={(i) => i}>
                  {(index) => <span>{untrack(() => view().days[index()])!.number}</span>}
                </For>
              </span>
            </span>
          </span>
        </span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * DeliveryPicker Options, Summary
 * -----------------------------------------------------------------------------------------------*/
interface DeliveryPickerOptionsProps extends Omit<DivProps, "children"> {}

const DeliveryPickerOptions = (props: DeliveryPickerOptionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "style"]);
  const { id, isDisabled, view, words } = useDeliveryPicker();
  const count = (): number => view().options.length;
  return (
    <div
      role="radiogroup"
      aria-label={words.options}
      {...rest}
      class={composeSlotClassName(SLOTS.options, local.class)}
      data-delivery-options=""
      data-slot="delivery-picker-options"
      style={{ "--delivery-columns": String(optionColumns(count())), ...((local.style as object | undefined) ?? {}) }}
    >
      <For each={indexes(count())} by={(i) => i}>
        {(index) => {
          const option = untrack(() => view().options[index()]);
          return (
            <label
              class={SLOTS.option()}
              data-delivery-option=""
              data-full={option?.isFull ? "" : undefined}
              data-none={option ? undefined : ""}
              data-slot="delivery-picker-option"
            >
              <input
                type="radio"
                autoComplete="off"
                defaultChecked={Boolean(option?.isChosen)}
                class={SLOTS.radio()}
                data-rk="ArrowLeft ArrowRight"
                disabled={!option || option.isFull || untrack(isDisabled)}
                name={`${id}.option`}
                value={option?.id ?? ""}
              />
              <span class={SLOTS.name()} data-delivery-name="">
                {option?.label ?? ""}
              </span>
              <span class={SLOTS.detail()} data-delivery-detail="">
                {option?.detail ?? ""}
              </span>
            </label>
          );
        }}
      </For>
      <span aria-hidden="true" class={SLOTS.mark()} data-delivery-mark="" />
    </div>
  );
};

interface DeliveryPickerSummaryProps extends Omit<DivProps, "children"> {}

const DeliveryPickerSummary = (props: DeliveryPickerSummaryProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { view } = useDeliveryPicker();
  const first = untrack(view);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.summary, local.class)} data-slot="delivery-picker-summary">
      <span dir="auto" class={SLOTS.chosen()} data-delivery-summary="">
        {first.summary}
      </span>
      <span class={SLOTS.cost()} data-delivery-cost="">
        {first.cost}
      </span>
    </div>
  );
};

export { DeliveryPickerRoot, DeliveryPickerGoal, DeliveryPickerWays, DeliveryPickerDays, DeliveryPickerOptions, DeliveryPickerSummary };
export type {
  DeliveryDay,
  DeliveryOption,
  DeliveryPickerDaysProps,
  DeliveryPickerGoalProps,
  DeliveryPickerLabels,
  DeliveryPickerOptionsProps,
  DeliveryPickerRootProps,
  DeliveryPickerSummaryProps,
  DeliveryPickerWaysProps,
  DeliveryValue,
  DeliveryWay,
};
