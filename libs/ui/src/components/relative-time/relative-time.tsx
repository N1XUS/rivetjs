// RelativeTime: "3 minutes ago" that stays true. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - Unit choice, words and the one timer of the page = `@rivetjs/cdk/relative-time`. The server prints the text for its own
//   `now`; the browser takes over once the element is on screen.
// - Without `now` the server cannot say how long ago something was, so it prints the date itself.
// - The exact date is in a tooltip (ui Tooltip). The element is focusable only then, so a keyboard reaches the tooltip.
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

interface RelativeTimeRootProps extends Omit<JSX.IntrinsicElements["time"], "class" | "children" | "dateTime"> {
  /** The moment: a `Date`, epoch milliseconds or an ISO string. */
  date: Moment;
  /** The server's clock at render, from your loader. Server and browser then print the same first text. */
  now?: Moment;
  /** "3 minutes ago", "3 min. ago" or the shortest the language has. @default "long" */
  format?: RelativeTimeFormatOptions["format"];
  /** `"minute"`: everything under a minute is "now". @default "second" */
  smallestUnit?: RelativeTimeFormatOptions["smallestUnit"];
  /**
   * The reader's IANA time zone. It turns "1 day ago" into "yesterday" and fixes the zone of the exact date. Without it the
   * exact date is in the zone of the browser.
   */
  timeZone?: string;
  /** Overrides the locale of the nearest `I18nProvider`. */
  locale?: string;
  /** Format of the exact date. @default { dateStyle: "long", timeStyle: "short" } */
  dateFormat?: Intl.DateTimeFormatOptions;
  /** Shows the exact date on hover and focus. @default true */
  hasTooltip?: boolean;
  class?: string;
}

const KEYS = ["class", "date", "dateFormat", "format", "hasTooltip", "locale", "now", "smallestUnit", "timeZone"] as const;

type RelativeTimeValues = Pick<RelativeTimeRootProps, "date" | "dateFormat" | "format" | "locale" | "now" | "smallestUnit" | "timeZone">;

const EXACT: Intl.DateTimeFormatOptions = { dateStyle: "long", timeStyle: "short" };

/** The whole date, or "" for a broken one. */
function exactDate(values: RelativeTimeValues, locale: string, timeZone = values.timeZone): string {
  const time = new Date(values.date);
  if (Number.isNaN(time.getTime())) return "";
  return cachedIntl(Intl.DateTimeFormat, values.locale ?? locale, { ...(values.dateFormat ?? EXACT), ...(timeZone ? { timeZone } : {}) }).format(time);
}

const isoOf = (date: Moment): string | undefined => {
  const time = new Date(date);
  return Number.isNaN(time.getTime()) ? undefined : time.toISOString();
};

const RelativeTimeText = (props: RelativeTimeRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, KEYS);
  const locale = useLocale().locale;
  const options = (): RelativeTimeFormatOptions => ({
    locale: local.locale ?? locale,
    format: local.format,
    smallestUnit: local.smallestUnit,
    timeZone: local.timeZone,
  });
  const text = signal(
    untrack(() => (local.now === undefined ? exactDate(local, locale, local.timeZone ?? "UTC") : formatRelativeTime(local.date, local.now, options()))),
  );
  clientEffect(() => followRelativeTime(local.date, (next) => text.set(next), { ...options(), now: local.now }), { when: "visible" });
  if (local.hasTooltip === false)
    return (
      <time {...rest} class={composeSlotClassName(SLOTS.base, local.class)} data-slot="relative-time" dateTime={isoOf(local.date)}>
        {text()}
      </time>
    );
  // The Tooltip above hands its trigger handlers, ref and tab stop to the element (as ui Tooltip.Trigger does).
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
