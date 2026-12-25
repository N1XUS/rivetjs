// The title of several weeks in few words (`rangeInMonths`, Rivet): months and year, without the words between them.
import { describe, expect, it } from "vitest";
import { CalendarDate } from "@rivetjs/cdk/date";
import { rangeInMonths } from "../calendar/behaviour.tsx";
import type { AnyCalendarState } from "../state/calendar.ts";

const title = (locale: string, from: [number, number, number], to: [number, number, number]): string =>
  rangeInMonths({ locale, timeZone: "UTC" } as AnyCalendarState, new CalendarDate(...from), new CalendarDate(...to)).replace(/\s/gu, " ");
const LOCALES = ["en", "uk", "de", "fr", "es", "pt-BR", "pl", "ru", "fi", "vi", "ja", "ar", "he", "hi"];

describe("the title of several weeks", () => {
  it("names two months and their years", () => {
    expect(title("en", [2026, 12, 13], [2027, 1, 9])).toBe("Dec 2026 – Jan 2027");
    expect(title("uk", [2026, 12, 13], [2027, 1, 9])).toBe("груд. 2026 – січ. 2027");
    expect(title("pt-BR", [2026, 12, 13], [2027, 1, 9])).toBe("dez. 2026 – jan. 2027");
    expect(title("vi", [2026, 12, 13], [2027, 1, 9])).toBe("thg 12/2026 – thg 1/2027");
  });
  it("says the same year once", () => {
    expect(title("en", [2026, 9, 27], [2026, 10, 24])).toBe("Sep – Oct 2026");
    expect(title("uk", [2026, 9, 27], [2026, 10, 24])).toBe("вер. – жовт. 2026");
    expect(title("pl", [2026, 9, 27], [2026, 10, 24])).toBe("wrz – paź 2026");
  });
  it("is one month where all of it is", () => {
    expect(title("en", [2026, 12, 6], [2026, 12, 19])).toBe("December 2026");
  });
  it("keeps the signs that belong to a number", () => {
    expect(title("ko", [2026, 12, 13], [2027, 1, 9])).toMatch(/2026년 12월.*2027년 1월/);
  });
  it.each(LOCALES)("is short in %s", (locale) => {
    for (let month = 1; month <= 12; month++) {
      const text = title(locale, [2026, month, 27], month === 12 ? [2027, 1, 23] : [2026, month + 1, 23]);
      expect([...text.replace(/\p{M}/gu, "")].length, text).toBeLessThanOrEqual(25);
      expect(text).not.toMatch(/ (de|р\.|г\.)( |$)/);
      expect(text).toMatch(/\p{Nd}/u);
    }
  });
});
