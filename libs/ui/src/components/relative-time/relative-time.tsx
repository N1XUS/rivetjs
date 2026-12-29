import { focusableProps } from "@rivetjs/cdk/focusable";
import { useLocale } from "@rivetjs/cdk/i18n";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";
import { mergeProps } from "@rivetjs/cdk/interactions/merge-props";
import { followRelativeTime, formatRelativeTime } from "@rivetjs/cdk/relative-time";
import type { Moment, RelativeTimeFormatOptions } from "@rivetjs/cdk/relative-time";
import { signal, untrack } from "@rivetjs/reactivity";
import { clientEffect } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import { relativeTimeVariants } from "../../../styles/src/components/relative-time/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { TooltipContent, TooltipRoot } from "../tooltip/tooltip.tsx";

const SLOTS = relativeTimeVariants();

/** Props of a moment that is told as the time since then. */
interface RelativeTimeRootProps extends Omit<
  JSX.IntrinsicElements["time"],
  "class" | "children" | "dateTime"
> {
  /** The moment to tell: a `Date`, epoch milliseconds or an ISO string. */
  date: Moment;
  /**
   * The clock of the server at render, from your loader. Server and browser then write the same first text.
   * Without it the server writes the date.
   */
  now?: Moment;
  /**
   * How long the words are: "3 minutes ago", "3 min. ago" or the shortest the language has.
   *
   * @default "long"
   */
  format?: RelativeTimeFormatOptions["format"];
  /**
   * The smallest unit that is counted. `"minute"` says "now" for everything under a minute.
   *
   * @default "second"
   */
  smallestUnit?: RelativeTimeFormatOptions["smallestUnit"];
  /**
   * The reader's IANA time zone. It turns "1 day ago" into "yesterday" and fixes the zone of the exact date. Without it the
   * exact date is in the zone of the browser.
   */
  timeZone?: string;
  /** The language of the words and the date, in place of that of the nearest `I18nProvider`. */
  locale?: string;
  /** How the exact date is written. @default { dateStyle: "long", timeStyle: "short" } */
  dateFormat?: Intl.DateTimeFormatOptions;
  /** Shows the exact date on hover and focus, which makes every moment a stop for Tab. @default true */
  hasTooltip?: boolean;
  /** Added to our classes, and wins over them. */
  class?: string;
}

const KEYS = [
  "class",
  "date",
  "dateFormat",
  "format",
  "hasTooltip",
  "locale",
  "now",
  "smallestUnit",
  "timeZone",
] as const;

/** The props that decide how a moment is written. */
type RelativeTimeValues = Pick<
  RelativeTimeRootProps,
  "date" | "dateFormat" | "format" | "locale" | "now" | "smallestUnit" | "timeZone"
>;

const EXACT: Intl.DateTimeFormatOptions = { dateStyle: "long", timeStyle: "short" };

/** Writes the whole date for the tooltip, or nothing for a broken one. */
function exactDate(values: RelativeTimeValues, locale: string, timeZone = values.timeZone): string {
  const time = new Date(values.date);
  if (Number.isNaN(time.getTime())) return "";
  return cachedIntl(Intl.DateTimeFormat, values.locale ?? locale, {
    ...(values.dateFormat ?? EXACT),
    ...(timeZone ? { timeZone } : {}),
  }).format(time);
}

/** Writes the moment for machines, as `datetime` wants it, and nothing for a broken one. */
const isoOf = (date: Moment): string | undefined => {
  const time = new Date(date);
  return Number.isNaN(time.getTime()) ? undefined : time.toISOString();
};

/** The words themselves in a `time` element, which take the trigger of the tooltip when there is one. */
const RelativeTimeText = (props: RelativeTimeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, KEYS);
  const locale = useLocale().locale;
  /** How the words are written, as the props say now. */
  const options = (): RelativeTimeFormatOptions => ({
    locale: local.locale ?? locale,
    format: local.format,
    smallestUnit: local.smallestUnit,
    timeZone: local.timeZone,
  });
  const text = signal(
    untrack(() =>
      local.now === undefined
        ? exactDate(local, locale, local.timeZone ?? "UTC")
        : formatRelativeTime(local.date, local.now, options()),
    ),
  );
  clientEffect(
    () => followRelativeTime(local.date, (next) => text.set(next), { ...options(), now: local.now }),
    { when: "visible" },
  );
  if (local.hasTooltip === false)
    return (
      <time
        {...rest}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-slot="relative-time"
        dateTime={isoOf(local.date)}
      >
        {text()}
      </time>
    );
  // The Tooltip above hands its handlers, ref and tab stop to this element, as its own Trigger would.
  const merged = mergeProps(focusableProps({}), rest as Record<string, unknown>);
  return (
    <time
      {...(merged as JSX.IntrinsicElements["time"])}
      ref={merged.ref as never}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-slot="relative-time"
      dateTime={isoOf(local.date)}
    >
      {text()}
    </time>
  );
};

/**
 * How long ago something was, "3 minutes ago", which stays true while the page is open. The exact date is in
 * a tooltip.
 */
const RelativeTimeRoot = (props: RelativeTimeRootProps): JSX.Element => {
  const locale = useLocale().locale;
  if (props.hasTooltip === false) return <RelativeTimeText {...props} />;
  return (
    <TooltipRoot>
      <RelativeTimeText {...props} />
      <TooltipContent>{exactDate(props, locale)}</TooltipContent>
    </TooltipRoot>
  );
};

export { RelativeTimeRoot };
export type { RelativeTimeRootProps };
