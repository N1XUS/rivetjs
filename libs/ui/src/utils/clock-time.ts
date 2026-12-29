/** A moment as "14:02", written for the locale. A text is taken as it is. `timeZone` keeps server and browser on the same hour. */
export function clockTime(value: string | number | Date, locale: string, timeZone?: string): string {
  if (typeof value === "string") return value;
  return new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", timeZone }).format(value);
}
