import { timeText } from "@rivetjs/cdk/day-axis";
import { cachedIntl } from "@rivetjs/cdk/i18n/intl-cache";

const MINUTE = 60_000;

/** The props that say how times and numbers are written. */
export interface FormatProps {
  /** When it will begin, or when it has begun: milliseconds since 1970. */
  startsAt: number;
  /** Where the garden is: `"Europe/Kyiv"`. @default "UTC" */
  timeZone?: string;
  /** Language of times and numbers. @default the nearest I18nProvider */
  locale?: string;
  /** How a pressure is written. `"short"`: on a handle, without the unit. @default "2.2 bar", "2.2" */
  formatPressure?: (bar: number, part: "full" | "short") => string;
  /** How an amount of water is written. @default "60 L", in the language of the page */
  formatVolume?: (litres: number) => string;
}

/** Writes times and numbers in the language of the page. A time is in minutes since the start. */
export interface Formats {
  /** The language that times and numbers are written in. */
  locale(): string;
  /** The time of day, such as "22:15". */
  clock(minute: number): string;
  /** A number of minutes, such as "12 min". */
  minutes(value: number): string;
  /** Minutes that are left, rounded up and never less than one. */
  left(value: number): string;
  /** An amount of water, such as "60 L". */
  volume(litres: number): string;
  /** An amount of water, or nothing when no flow is known. */
  litres(value: number): string | undefined;
  /** A pressure with its unit, such as "2.2 bar". */
  pressure(bar: number): string;
  /** A pressure without its unit, for a handle. */
  shortPressure(bar: number): string;
}

/** Makes the formats out of the props. `near` is the language around the component. */
export function createFormats(props: FormatProps, near: string): Formats {
  /** The language of the app, or the one around the component. */
  const locale = (): string => props.locale ?? near;
  /** Writes a whole number with a short unit. */
  const inUnit = (value: number, unit: string): string =>
    cachedIntl(Intl.NumberFormat, locale(), {
      style: "unit",
      unit,
      unitDisplay: "short",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value);
  /** Writes a number with one digit after the point. */
  const oneDigit = (value: number): string =>
    cachedIntl(Intl.NumberFormat, locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(
      value,
    );

  const formats: Formats = {
    locale,
    clock: (minute) => timeText(props.startsAt + minute * MINUTE, locale(), props.timeZone),
    minutes: (value) => inUnit(value, "minute"),
    left: (value) => formats.minutes(Math.max(1, Math.ceil(value - 0.01))),
    volume: (litres) => props.formatVolume?.(litres) ?? inUnit(Math.round(litres), "liter"),
    litres: (value) => (value > 0 ? formats.volume(value) : undefined),
    // `Intl` knows no bar.
    pressure: (bar) => props.formatPressure?.(bar, "full") ?? `${formats.shortPressure(bar)}\u00a0bar`,
    shortPressure: (bar) => props.formatPressure?.(bar, "short") ?? oneDigit(bar),
  };
  return formats;
}
