// DeviceTile: a device to switch on one press, that opens into its own details: what it used, when it goes off.
// Spec: docs/design/specs/2026-12-24-home-devices-design.md.
// - The change of shape is `attachDeviceTile` of `@rivetjs/cdk/device-tile`; the tile is one element, open or not.
// - What is true, what was asked and what got no answer look different (`@rivetjs/cdk/device`): full, pale, red.
import { attachDeviceTile, type DeviceTileController } from "@rivetjs/cdk/device-tile";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { createContext, onCleanup, signal, untrack, useContext } from "@rivetjs/reactivity";
import { Icon } from "@rivetjs/kit/icon";
import { clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Power, X } from "lucide";

import { deviceTileVariants } from "../../../styles/src/components/device-tile/index.ts";
import { createAnswer } from "../../utils/answer.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { TextSwapRoot } from "../text-swap/index.ts";

const SLOTS = deviceTileVariants();

/* -------------------------------------------------------------------------------------------------
 * DeviceTile Group
 * -----------------------------------------------------------------------------------------------*/
interface DeviceTileGroupProps extends Omit<JSX.IntrinsicElements["div"], "class"> {
  /** `DeviceTile`s, as direct children. An open one lies over the others. */
  children?: Content;
  class?: string;
}
const GroupContext = createContext(false);

const DeviceTileGroup = (props: DeviceTileGroupProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <Provider token={GroupContext} value={true}>
      <div role="group" {...rest} class={composeSlotClassName(SLOTS.group, local.class)} data-device-group="" data-slot="device-tile-group">
        {local.children}
      </div>
    </Provider>
  );
};

/* -------------------------------------------------------------------------------------------------
 * DeviceTile Root
 * -----------------------------------------------------------------------------------------------*/
interface DeviceTileLabels {
  on: string;
  off: string;
  unanswered: string;
  /** Name of the button that opens it. */
  open: (name: string) => string;
  close: string;
}

const LABELS: DeviceTileLabels = { on: "On", off: "Off", unanswered: "No answer", open: (name) => `${name}, details`, close: "Close" };

interface DeviceTileRootProps extends Omit<JSX.IntrinsicElements["div"], "class" | "ref" | "onChange"> {
  name: string;
  /** Anything of 24 px: `<Icon icon={Coffee} />`. */
  icon?: Content;
  /** It is on. Only what the device itself said. */
  value: boolean;
  /** What it was asked to be, until it answers: pale. */
  asked?: boolean;
  /** It was asked and did not answer: red. */
  isUnanswered?: boolean;
  /** The switch was pressed. While a returned promise is open the tile is pale; if it fails, the device did not answer. */
  onChange?: (value: boolean) => unknown;
  /** What it does right now, in words: "82 W", "35 min left". @default "On" or "Off" */
  status?: string;
  /** Under the status when open: "0.42 kWh today". */
  detail?: string;
  /** How far its work is, 0 to 1. The fill shows it instead of on and off. */
  progress?: number;
  /** The work is done: say in `status` what to do now. */
  isFinished?: boolean;
  /** It will switch by itself: a ring around the switch. */
  isTimed?: boolean;
  isOpen?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  isDisabled?: boolean;
  labels?: Partial<DeviceTileLabels>;
  /** What there is to see when it is open: `DeviceTile.History`, `DeviceTile.Timer`, or your own. Without it, or without a group, it does not open. */
  children?: Content;
  class?: string;
}

const DeviceTileRoot = (props: DeviceTileRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "asked",
    "children",
    "class",
    "defaultOpen",
    "detail",
    "icon",
    "isDisabled",
    "isFinished",
    "isOpen",
    "isTimed",
    "isUnanswered",
    "labels",
    "name",
    "onChange",
    "onOpenChange",
    "progress",
    "status",
    "value",
  ]);
  const canOpen = useContext(GroupContext) && untrack(() => local.children) !== undefined;
  const root = createRef<HTMLDivElement>();
  const words = <K extends keyof DeviceTileLabels>(key: K): DeviceTileLabels[K] => local.labels?.[key] ?? LABELS[key];

  const answer = createAnswer<boolean>();
  const asked = (): boolean | undefined => local.asked ?? answer.asked();
  const isAsked = (): boolean => asked() !== undefined && asked() !== local.value;
  const isUnanswered = (): boolean => !isAsked() && (local.isUnanswered || answer.isUnanswered());
  const wanted = (): boolean => asked() ?? local.value;
  const state = (): string => (isUnanswered() ? "unanswered" : isAsked() ? "asked" : local.value ? "on" : "off");
  const status = (): string => (isUnanswered() ? words("unanswered") : (local.status ?? words(local.value ? "on" : "off")));
  const level = (): number => (local.progress === undefined ? Number(wanted()) : Math.min(1, Math.max(0, local.progress)));
  const flip = (): void => {
    const next = !wanted();
    answer.wait(next, local.onChange?.(next));
  };

  const ownOpen = signal(untrack(() => local.defaultOpen) ?? false);
  const isOpen = (): boolean => canOpen && (local.isOpen ?? ownOpen());
  const setOpen = (next: boolean): void => {
    if (local.isOpen === undefined) ownOpen.set(next);
    local.onOpenChange?.(next);
  };

  const facts = () => ({ isOpen: isOpen(), isFinished: local.isFinished ?? false });
  /** What the tile was told last. A change that wakes a cold tile finds it as it was. */
  let shown = untrack(facts);
  const first = shown;
  let tile: DeviceTileController | undefined;
  const attach = (): DeviceTileController | undefined =>
    untrack(() => {
      const element = root();
      if (!element) return undefined;
      return (tile ??= attachDeviceTile(element, {
        get isOpen() {
          return shown.isOpen;
        },
        get isFinished() {
          return shown.isFinished;
        },
        onClose: () => setOpen(false),
      }));
    });
  clientEffect(
    () => {
      const next = facts();
      if (next.isOpen === shown.isOpen && next.isFinished === shown.isFinished) return;
      const attached = attach();
      shown = next;
      attached?.refresh();
    },
    { when: "interaction" },
  );
  onCleanup(() => tile?.destroy());

  return (
    <div
      {...rest}
      ref={root}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-device-tile=""
      data-disabled={local.isDisabled ? "true" : undefined}
      data-finished={local.isFinished ? "true" : undefined}
      data-open={first.isOpen ? "" : undefined}
      data-slot="device-tile"
      data-state={state()}
      onKeyDown={(event) => attach()?.key(event)}
      onPointerDown={() => void attach()}
    >
      <div class={SLOTS.face()} data-device-face="">
        <span aria-hidden="true" class={SLOTS.back()}>
          <span class={SLOTS.level()} data-device-level="">
            <span
              class={SLOTS.fill()}
              data-progress={local.progress === undefined ? undefined : ""}
              style={{ transform: `translateY(${(1 - level()) * 100}%)` }}
            />
          </span>
        </span>
        {canOpen ? (
          <button
            type="button"
            aria-expanded={isOpen()}
            aria-label={words("open")(local.name)}
            class={SLOTS.expand()}
            data-device-expand=""
            disabled={local.isDisabled}
            onClick={() => setOpen(true)}
          />
        ) : null}
        <span aria-hidden="true" class={SLOTS.icon()} data-device-icon="">
          <span class={SLOTS.picture()}>{local.icon}</span>
        </span>
        <span class={SLOTS.name()} data-device-name="">
          {local.name}
        </span>
        <span class={SLOTS.status()} data-device-status="">
          <TextSwapRoot animation="status">{status()}</TextSwapRoot>
        </span>
        <button
          type="button"
          role="switch"
          aria-busy={isAsked() ? "true" : undefined}
          aria-checked={wanted()}
          aria-label={local.name}
          class={SLOTS.power()}
          data-device-power=""
          data-timed={local.isTimed ? "true" : undefined}
          disabled={local.isDisabled}
          onClick={flip}
        >
          <svg aria-hidden="true" class={SLOTS.ring()} viewBox="0 0 48 48">
            <circle cx="24" cy="24" r="22.5" />
          </svg>
          <Icon icon={Power} />
        </button>
        {canOpen ? (
          <>
            <button type="button" aria-label={words("close")} class={SLOTS.close()} data-device-close="" onClick={() => setOpen(false)}>
              <Icon icon={X} />
            </button>
            <div class={SLOTS.panel()} data-device-panel="" data-slot="device-tile-panel">
              <span class={SLOTS.detail()}>{local.detail}</span>
              {local.children}
            </div>
          </>
        ) : null}
        <span class={SLOTS.live()} role="status">
          {isUnanswered() || local.isFinished ? `${local.name}. ${status()}` : ""}
        </span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * DeviceTile History
 * -----------------------------------------------------------------------------------------------*/
interface DeviceTileHistoryProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /** What it says in one sentence, for a screen reader: "Power of the last 24 hours". */
  "aria-label": string;
  /** How much, oldest first, in any unit. The last one is now. */
  values: readonly number[];
  /** Words under the bars, spread from the first to the last. */
  labels?: readonly string[];
  class?: string;
}

const DeviceTileHistory = (props: DeviceTileHistoryProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "labels", "values"]);
  const top = (): number => Math.max(...local.values, 0) || 1;
  return (
    <div role="img" {...rest} class={composeSlotClassName(SLOTS.history, local.class)} data-slot="device-tile-history">
      <span class={SLOTS.bars()}>
        {local.values.map((value, i) => (
          <i class={SLOTS.bar()} style={{ height: `${Math.max(3, (value / top()) * 100)}%`, "--device-tile-index": String(i) }} />
        ))}
      </span>
      {local.labels ? (
        <span class={SLOTS.hours()}>
          {local.labels.map((label) => (
            <span>{label}</span>
          ))}
        </span>
      ) : null}
    </div>
  );
};

/* -------------------------------------------------------------------------------------------------
 * DeviceTile Timer
 * -----------------------------------------------------------------------------------------------*/
interface DeviceTileTimerProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children" | "onChange"> {
  /** What the times are for, and once one is chosen, what will happen: "Switch off after", "Switches off at 15:40". */
  children?: string;
  /** Minutes to choose from. */
  options: readonly number[];
  /** The chosen one, `null` for none. */
  value: number | null;
  /** Another one, or `null`: the chosen one was pressed again. */
  onChange?: (minutes: number | null) => void;
  /** How a time is written. @default "15 min", "1 hr", in the language of the page */
  optionText?: (minutes: number) => string;
  /** @default the nearest I18nProvider */
  locale?: string;
  class?: string;
}

const DeviceTileTimer = (props: DeviceTileTimerProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "locale", "onChange", "optionText", "options", "value"]);
  const near = useLocale().locale;
  const text = (minutes: number): string => {
    if (local.optionText) return local.optionText(minutes);
    const isHours = minutes >= 60 && minutes % 30 === 0;
    return cachedIntl(Intl.NumberFormat, local.locale ?? near, { style: "unit", unit: isHours ? "hour" : "minute", unitDisplay: "short" }).format(
      isHours ? minutes / 60 : minutes,
    );
  };
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.timer, local.class)} data-slot="device-tile-timer">
      <TextSwapRoot animation="status" class={SLOTS.timerText()}>
        {local.children ?? ""}
      </TextSwapRoot>
      <div role="group" aria-label={local.children} class={SLOTS.options()}>
        {local.options.map((minutes) => (
          <button
            type="button"
            aria-pressed={local.value === minutes}
            class={SLOTS.option()}
            onClick={() => local.onChange?.(local.value === minutes ? null : minutes)}
          >
            {text(minutes)}
          </button>
        ))}
      </div>
    </div>
  );
};

export { DeviceTileGroup, DeviceTileHistory, DeviceTileRoot, DeviceTileTimer };
export type { DeviceTileGroupProps, DeviceTileHistoryProps, DeviceTileLabels, DeviceTileRootProps, DeviceTileTimerProps };
