import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { controllable, setControlledValue } from "@rivetjs/cdk/interactions";
import type { ControlledState } from "@rivetjs/cdk/interactions";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { clientEffect, Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { accessorIfLive } from "../../utils/live.tsx";
import { PopoverRoot } from "../popover/popover.tsx";
import { createCleanup } from "./cleanup.tsx";
import { ContextMeterContext } from "./context.ts";
import type { ContextMeterContextValue } from "./context.ts";
import { DEFAULT_LABELS } from "./labels.ts";
import type { ContextMeterLabels } from "./labels.ts";
import { ContextMeterPopover } from "./panel.tsx";
import { ContextMeterTrigger } from "./trigger.tsx";
import type { ContextMeterState, ContextPart } from "./types.ts";

/** What an app passes to `ContextMeter` to show its memory and to make room. */
export interface ContextMeterRootProps {
  /** What takes the room, the largest or the most useful first. */
  parts: readonly ContextPart[];
  /** Tokens that fit into the memory at most. */
  limit: number;
  /** From this share on (0 to 1) the ring is amber and the words change. @default 0.85 */
  warnAt?: number;
  /** Tokens at which the app cleans up by itself: a mark in the bar and "56K until cleanup". */
  cleanupAt?: number;
  /** Makes room. Return a promise and the panel says so until it is done. */
  onCleanup?: () => void | Promise<unknown>;
  /** Tells the panel that the app is cleaning up by itself. */
  isCleaning?: boolean;
  /** Takes an item out. Without it no item has a button. */
  onRemoveItem?: (partId: string, itemId: string) => void;
  /** Writes tokens as text wherever the meter shows them. @default short in the language of the page: 124K */
  formatTokens?: (tokens: number, locale: string) => string;
  /** Whether the panel is open: a value, an accessor or a two-way Signal. */
  isOpen?: boolean | Signal<boolean> | (() => boolean);
  /** Whether the panel is open at the start, when the component holds it. @default false */
  defaultOpen?: boolean;
  /** Called each time the panel opens or closes. */
  onOpenChange?: (isOpen: boolean) => void;
  /** The words, for another language or another tone. */
  labels?: Partial<ContextMeterLabels>;
  /** The parts, in your order. @default the button and the panel */
  children?: Content;
}

/** Holds the numbers and the cleanup, and connects the button with its panel. */
export const ContextMeterRoot = (props: ContextMeterRootProps): JSX.Element => {
  const locale = useLocale().locale;
  const open: ControlledState<boolean> = controllable<boolean>(
    accessorIfLive(props, "isOpen") as boolean | undefined,
    props.defaultOpen ?? false,
    (isOpen: boolean) => props.onOpenChange?.(isOpen),
  );

  /** Adds up the tokens of all parts. */
  const used = (): number => props.parts.reduce((sum, part) => sum + tokensOf(part), 0);
  /** Works out the used share, from 0 to 100. */
  const percent = (): number => shareOf(used(), props.limit);
  const cleanup = createCleanup({
    used,
    isCleaningByApp: () => !!props.isCleaning,
    onCleanup: () => props.onCleanup?.(),
  });
  onCleanup(cleanup.destroy);
  clientEffect(
    () => {
      const isRunning = cleanup.isRunning();
      untrack(() => cleanup.follow(isRunning));
    },
    { when: "interaction" },
  );

  const meter: ContextMeterState = {
    parts: () => props.parts,
    tokensOf,
    used,
    limit: () => props.limit,
    percent,
    isNearlyFull: () => percent() >= (props.warnAt ?? 0.85) * 100,
    isCleaning: cleanup.isRunning,
    left: () => (props.cleanupAt === undefined ? undefined : Math.max(0, props.cleanupAt - used())),
    cleanup: cleanup.start,
    isOpen: () => open.value(),
    setOpen: (isOpen) => setControlledValue(open, isOpen),
  };
  const context: ContextMeterContextValue = {
    meter,
    partOf: (id) => props.parts.find((part) => part.id === id),
    label: (key) => props.labels?.[key] ?? DEFAULT_LABELS[key],
    tokensText: (tokens) => props.formatTokens?.(tokens, locale) ?? shortNumber(tokens, locale),
    percentText: (value) => wholePercent(value, locale),
    freed: cleanup.freed,
    markAt: () =>
      props.cleanupAt === undefined ? undefined : Math.min(100, (props.cleanupAt / props.limit) * 100),
    hasCleanup: () => !!props.onCleanup,
    remove: props.onRemoveItem ? (part, item) => props.onRemoveItem!(part.id, item.id) : undefined,
    pointedPart: signal<string | undefined>(undefined),
  };
  return (
    <Provider token={ContextMeterContext} value={context}>
      <PopoverRoot isOpen={meter.isOpen()} onOpenChange={meter.setOpen}>
        {props.children ?? (
          <>
            <ContextMeterTrigger />
            <ContextMeterPopover />
          </>
        )}
      </PopoverRoot>
    </Provider>
  );
};

/** Counts the tokens of a part: its own number, or the sum of its items. */
const tokensOf = (part: ContextPart): number =>
  part.tokens ?? part.items?.reduce((sum, item) => sum + item.tokens, 0) ?? 0;

/** Turns tokens into a share of the limit, from 0 to 100. */
const shareOf = (tokens: number, limit: number): number =>
  limit > 0 ? Math.min(100, Math.max(0, (tokens / limit) * 100)) : 0;

/** Writes a number in short, such as 124K, in the given language. */
const shortNumber = (value: number, locale: string): string =>
  cachedIntl(Intl.NumberFormat, locale, { notation: "compact" }).format(value);

/** Writes a share from 0 to 100 as whole percent in the given language. */
const wholePercent = (value: number, locale: string): string =>
  cachedIntl(Intl.NumberFormat, locale, { style: "percent", maximumFractionDigits: 0 }).format(value / 100);
