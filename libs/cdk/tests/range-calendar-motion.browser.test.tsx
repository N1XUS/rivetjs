// The band of a range and its two ends on their way (`@rivetjs/cdk/range-calendar/motion`), with real pointer and key events.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flush, cleanup, render } from "@rivetjs/runtime/testing";
import { I18nProvider } from "../i18n/i18n-provider.tsx";
import { RangeCalendar, CalendarCell, CalendarGrid, CalendarGridBody, CalendarGridHeader, CalendarHeaderCell, CalendarHeading } from "../calendar/index.tsx";
import type { RangeCalendarProps } from "../calendar/index.tsx";
import { attachRangeCalendarMotion, type CalendarMotion } from "../range-calendar/motion.ts";
import { Button } from "../button/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async () => {
  for (let i = 0; i < 3; i++) await flush();
};
const until = async (condition: () => unknown, ms = 3000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const $$ = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const body = (i = 0) => $$("table > tbody:not([inert])")[i]!;
const day = (key: string) => $(`table > tbody:not([inert]) [data-date="${key}"]:not([data-outside-month])`);
const october = (n: number) => day(`2026-10-${String(n).padStart(2, "0")}`);
const parts = () => $$("tbody > [inert]");
const isAtRest = () => !parts().length && !$$("[data-mark-away]").length && !motion!.isMoving;
const rest = async () => {
  await until(isAtRest);
  await wait(20);
};

/** Bands as they are seen now: left and right in px of the body, week by week from the top. */
const bands = (i = 0) => {
  const from = body(i).getBoundingClientRect();
  return [...body(i).querySelectorAll<HTMLElement>(":scope > [inert]:not([style*='z-index: 9']) > div")]
    .map((outer) => {
      const right = outer.getBoundingClientRect().right - from.left;
      const left = outer.firstElementChild!.getBoundingClientRect().left - from.left;
      return { top: Math.round(outer.getBoundingClientRect().top - from.top), left: Math.max(left, 0), right: Math.min(right, from.width) };
    })
    .sort((a, b) => a.top - b.top);
};
/** Marks as they are seen now: their middle. */
const marks = (i = 0) => {
  const from = body(i).getBoundingClientRect();
  return [...body(i).querySelectorAll<HTMLElement>(":scope > [inert][style*='z-index: 9']")].map((mark) => {
    const { left, top, width, height } = mark.getBoundingClientRect();
    return { x: left + width / 2 - from.left, y: top + height / 2 - from.top };
  });
};
const middle = (key: HTMLElement) => {
  const box = key.getBoundingClientRect();
  const from = key.closest("tbody")!.getBoundingClientRect();
  return { x: box.left + box.width / 2 - from.left, y: box.top + box.height / 2 - from.top, left: box.left - from.left, right: box.right - from.left };
};

/** Looks at the first picture of everything that moves, and lets it go on. */
function atStart(look: () => void): void {
  const all = document.getAnimations().map((animation) => ({ animation, time: animation.currentTime }));
  for (const { animation } of all) {
    animation.pause();
    animation.currentTime = 0;
  }
  look();
  for (const { animation, time } of all) {
    animation.currentTime = time;
    animation.play();
  }
}

const send = (target: Element, type: string, more: PointerEventInit = {}) => {
  const { left, top, width, height } = target.getBoundingClientRect();
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      composed: true,
      pointerId: 7,
      pointerType: "mouse",
      isPrimary: true,
      button: 0,
      buttons: 1,
      width: 1,
      height: 1,
      clientX: left + width / 2,
      clientY: top + height / 2,
      ...more,
    }),
  );
};
const press = async (target: Element) => {
  send(target, "pointerdown");
  send(target, "pointerup", { buttons: 0 });
  await settle();
};
const over = async (target: Element) => {
  send(target, "pointerover", { buttons: 0 });
  await settle();
};

const BASE = `
#stage { width: 252px; font: 14px/20px sans-serif; }
#stage table { display: flex; flex-direction: column; border-spacing: 0; touch-action: pan-y; }
#stage thead, #stage tbody { display: grid; grid-template-columns: repeat(7, 1fr); }
#stage tr { display: contents; }
#stage th, #stage td { padding: 0; }
#stage td > div { height: 36px; margin: 2px 0; }
#stage td > div > span { display: grid; place-items: center; height: 100%; border-radius: 18px; }
#stage .row { display: flex; gap: 20px; width: 524px; }
#stage .row > * { width: 252px; }
#stage:has(.row) { width: 620px; }
`;
/** The band is the day, the mark is a part inside it. */
const INNER = `
#stage [data-selected] { background: rgb(200, 220, 255); }
#stage [data-selection-start] { border-radius: 18px 0 0 18px; }
#stage [data-selection-end] { border-radius: 0 18px 18px 0; }
#stage [data-selection-start][data-selection-end] { border-radius: 18px; }
#stage :is([data-selection-start], [data-selection-end]) > span { background: rgb(0, 0, 255); color: rgb(255, 255, 255); }
`;
/** A day is one box: the band in the middle, the mark at an end. */
const WHOLE = `
#stage [data-selected] { background: rgb(200, 220, 255); }
#stage :is([data-selection-start], [data-selection-end]) { background: rgb(0, 0, 255); color: rgb(255, 255, 255); }
`;

let motion: CalendarMotion | undefined;
let sheet: HTMLStyleElement;
const options: { isDisabled?: boolean } = {};
const attach = (state: Parameters<typeof attachRangeCalendarMotion>[0]) => (motion = attachRangeCalendarMotion(state, options));

beforeEach(() => {
  sheet = document.head.appendChild(document.createElement("style"));
  sheet.textContent = BASE + INNER;
});
afterEach(() => {
  cleanup();
  sheet.remove();
  motion = undefined;
  delete options.isDisabled;
});

type Options = Partial<RangeCalendarProps<never>> & { locale?: string; isDouble?: boolean; isStill?: boolean };
async function mount({ locale = "en-GB", isDouble, isStill, ...props }: Options = {}) {
  const grid = (months?: number) => (
    <CalendarGrid offset={months ? { months } : undefined}>
      <CalendarGridHeader>{(name) => <CalendarHeaderCell>{name}</CalendarHeaderCell>}</CalendarGridHeader>
      <CalendarGridBody>{(date) => <CalendarCell date={date}>{({ formattedDate }) => <span>{formattedDate}</span>}</CalendarCell>}</CalendarGridBody>
    </CalendarGrid>
  );
  render(() => (
    <I18nProvider locale={locale}>
      <div id="stage" dir={locale.startsWith("ar") ? "rtl" : "ltr"}>
        <RangeCalendar aria-label="Stay" defaultFocusedValue="2026-10-14" {...(isStill ? {} : { motion: attach })} {...(props as object)}>
          <header>
            <Button slot="previous">‹</Button>
            <CalendarHeading />
            <Button slot="next">›</Button>
          </header>
          {isDouble ? (
            <div class="row">
              {grid()}
              {grid(1)}
            </div>
          ) : (
            grid()
          )}
        </RangeCalendar>
      </div>
    </I18nProvider>
  ));
  await settle();
}
const STAY = { start: "2026-10-06", end: "2026-10-09" } as never;

/** What the days say, and how they look. */
const said = () =>
  $$("tbody:not([inert]) [data-date]").map((cell) => {
    const { backgroundColor, borderRadius, color } = getComputedStyle(cell);
    const inner = getComputedStyle(cell.firstElementChild!);
    return [
      cell.getAttribute("data-date"),
      cell.parentElement!.getAttribute("aria-selected"),
      cell.getAttribute("data-selected"),
      cell.getAttribute("data-selection-start"),
      cell.getAttribute("data-selection-end"),
      cell.getAttribute("style"),
      backgroundColor,
      borderRadius,
      color,
      inner.backgroundColor,
      inner.color,
    ].join(" ");
  });

describe("a range that changes", () => {
  it("takes the old band and its ends to the first day of a new one", async () => {
    await mount({ defaultValue: STAY });
    const [from, to] = [middle(october(6)), middle(october(9))];
    await press(october(15));
    atStart(() => {
      expect(marks().length).toBe(2);
      expect(marks()[0]!.x).toBeCloseTo(from.x, 0);
      expect(marks()[1]!.x).toBeCloseTo(to.x, 0);
      expect(bands()[0]!.left).toBeCloseTo(from.left, 0);
      expect(bands()[0]!.right).toBeCloseTo(to.right, 0);
    });
    // No day shows a band or an end of its own.
    expect(getComputedStyle(october(15).firstElementChild!).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    expect(october(15).parentElement!.getAttribute("aria-selected")).toBe("true");
    await wait(60);
    const way = marks()[0]!;
    expect(way.x).toBeGreaterThan(from.x + 2);
    expect(way.y).toBeGreaterThan(from.y + 2);
    await rest();
    expect(getComputedStyle(october(15).firstElementChild!).backgroundColor).toBe("rgb(0, 0, 255)");
  });

  it("fills the weeks from the side of the end that stays, and empties them to where the range goes", async () => {
    await mount();
    await press(october(7));
    await rest();
    await over(october(21));
    // 5-11 grows to the end of the week, 12-18 and 19-25 come from its beginning.
    atStart(() => {
      const start = bands();
      expect(start.length).toBe(3);
      expect(start[0]!.left).toBeCloseTo(middle(october(7)).left, 0);
      expect(start[1]!.right).toBeCloseTo(0, 0);
      expect(start[2]!.right).toBeCloseTo(0, 0);
      expect(marks().length).toBe(1);
      expect(marks()[0]!.x).toBeCloseTo(middle(october(7)).x, 0);
    });
    await wait(60);
    expect(bands()[1]!.right).toBeGreaterThan(20);
    await rest();
    await over(october(2));
    // Now 1-4 comes from its end, and the days after the seventh go back to it.
    atStart(() => expect(bands()[0]!.left).toBeGreaterThan(250));
    await wait(60);
    const [first, , , fourth] = bands();
    expect(first!.left).toBeLessThan(240);
    expect(fourth!.right).toBeLessThan(middle(october(21)).right - 5);
    await rest();
    expect(october(2).getAttribute("data-selection-start")).toBe("true");
    expect(october(7).getAttribute("data-selection-end")).toBe("true");
  });

  it("turns round where it is", async () => {
    await mount();
    await press(october(5));
    await rest();
    await over(october(11));
    // Held still, so a slow machine cannot make a step of it.
    const holdAt = (ms: number): void => {
      for (const animation of document.getAnimations()) {
        animation.pause();
        animation.currentTime = ms;
      }
    };
    holdAt(70);
    const seen = marks()[0]!.x;
    const band = bands()[0]!.right;
    await over(october(6));
    holdAt(0);
    expect(Math.abs(marks()[0]!.x - seen)).toBeLessThan(2);
    expect(Math.abs(bands()[0]!.right - band)).toBeLessThan(2);
    for (const animation of document.getAnimations()) animation.play();
    await rest();
    expect(october(6).getAttribute("data-selection-end")).toBe("true");
  });

  it("goes on from the next frame when it is turned", async () => {
    // Safari shows a running animation several ms ahead of `performance.now()`.
    await mount({ defaultValue: { start: "2026-10-05", end: "2026-10-05" } as never });
    const now = performance.now();
    let more = 0;
    vi.spyOn(performance, "now").mockImplementation(() => now + more);
    october(5).click();
    await settle();
    const over = (n: number) => october(n).dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
    over(8);
    await settle();
    const frames = () =>
      parts()
        .flatMap((part) => [part, ...part.querySelectorAll<HTMLElement>("*")])
        .flatMap((part) =>
          part
            .getAnimations()
            .map((each) => [part, (each.effect as KeyframeEffect).getKeyframes().map((frame) => new DOMMatrixReadOnly(String(frame.transform)).e)] as const),
        );
    const first = new Map(frames());
    // Keyframes begin with the next picture. Here that is this moment of the clock.
    for (const animation of document.getAnimations()) animation.startTime = now;
    more = 50;
    over(6);
    await settle();
    const place = (50 + 1000 / 60) * 0.06;
    let count = 0;
    for (const [part, xs] of frames()) {
      const old = first.get(part);
      if (!old) continue;
      const i = Math.floor(place);
      count++;
      expect(Math.abs(xs[0]! - (old[i]! + (old[i + 1]! - old[i]!) * (place - i)))).toBeLessThan(0.6);
    }
    expect(count).toBeGreaterThan(1);
    vi.restoreAllMocks();
    await rest();
  });

  it("goes to the other month over its last day", async () => {
    await mount({ isDouble: true, visibleDuration: { months: 2 } });
    await press(october(28));
    await rest();
    await over(day("2026-11-04"));
    atStart(() => {
      expect(marks(0).length).toBe(1);
      expect(marks(1).length).toBe(1);
      expect(marks(1)[0]!.x).toBeCloseTo(middle(day("2026-11-01")).x, 0);
    });
    await wait(80);
    expect(marks(0)[0]!.x).toBeGreaterThan(middle(october(28)).x + 5);
    await rest();
    expect(day("2026-11-04").getAttribute("data-selection-end")).toBe("true");
  });

  it("is mirrored where weeks run from right to left", async () => {
    await mount({ locale: "ar-EG" });
    await press(october(6));
    await rest();
    const cells = $$("tbody [data-date]:not([data-outside-month])");
    await over(cells[14]!);
    const width = body().getBoundingClientRect().width;
    atStart(() => expect(bands()[1]!.left).toBeCloseTo(width, 0));
    await wait(60);
    expect(bands()[1]!.left).toBeLessThan(width - 15);
    await rest();
  });

  it.each([
    ["with a mark inside the day", BASE + INNER],
    ["with days of one box", BASE + WHOLE],
    [
      "with gaps, borders and corners in shares",
      `${BASE}${INNER}#stage tbody { gap: 4px 3px; } #stage td > div { border: 2px solid transparent; } #stage [data-selected] { border-color: red; }`,
    ],
    [
      "with a ground, a border and a margin of its own on every day",
      `${BASE}#stage td > div { background: rgb(240, 240, 240); border: 2px solid rgb(9, 9, 9); }${INNER}#stage td > div > span { margin: 3px; height: 26px; }`,
    ],
    ["without any band", `${BASE}#stage [data-selected] { font-weight: 700; }`],
  ])("ends as a calendar that does not move, %s", async (_, css) => {
    sheet.textContent = css;
    const walk = async (isStill: boolean): Promise<string[][]> => {
      await mount({ defaultValue: STAY, isStill, isDateUnavailable: (date) => date.day === 26 });
      const seen: string[][] = [];
      for (const [kind, n] of [
        ["press", 15],
        ["over", 24],
        ["over", 12],
        ["over", 2],
        ["press", 3],
        ["press", 3],
        ["over", 20],
        ["press", 20],
      ] as const) {
        await (kind === "press" ? press : over)(october(n));
        if (isStill) await wait(10);
        else await rest();
        seen.push(said());
      }
      cleanup();
      return seen;
    };
    const still = await walk(true);
    const moved = await walk(false);
    moved.forEach((step, i) => expect(step, `step ${i}`).toEqual(still[i]));
  });

  it("shows no band beside the mark of a range that begins on the last day of a week", async () => {
    sheet.textContent = `${BASE}${INNER}#stage tr > td:last-child > [data-selection-start] { padding-inline-end: 7px; background-clip: content-box; }`;
    await mount({ defaultValue: STAY });
    const last = $$("table > tbody:not([inert]) > tr")[1]!.querySelector<HTMLElement>("td:last-child > [data-date]")!;
    const next = october(Number(last.textContent) + 3);
    await press(last);
    await rest();
    await over(next);
    let copy = "";
    atStart(() => {
      const twin = $$("tbody > [inert] [data-selection-start]:not([data-range-copy])").find((each) => !each.closest("[style*='z-index: 9']"))!;
      copy = getComputedStyle(twin).paddingInlineEnd;
    });
    await rest();
    expect(copy).toBe("7px");
    expect(getComputedStyle(last).paddingInlineEnd).toBe(copy);
  });

  it("shows the mark on its way where a day is one box", async () => {
    sheet.textContent = BASE + WHOLE;
    await mount({ defaultValue: STAY });
    await press(october(15));
    const looks = $$("tbody > [inert][style*='z-index: 9'] [data-selected]:not([data-range-copy])");
    expect(looks.length).toBe(2);
    for (const look of looks) expect(getComputedStyle(look).backgroundColor).toBe("rgb(0, 0, 255)");
    await rest();
  });

  it("leaves days outside the range their own border, and numbers their place inside a margin", async () => {
    let corners = "";
    sheet.textContent = `${BASE}#stage td > div { height: 36px; border: 0 solid; box-shadow: inset 0 0 0 1px rgb(9, 9, 9); }${INNER}#stage td > div > span { margin: 4px; height: 28px; }`;
    await mount({ defaultValue: STAY });
    await press(october(15));
    await over(october(17));
    atStart(() => {
      expect(getComputedStyle(october(14)).boxShadow).toContain("rgb(9, 9, 9)");
      expect(october(17).hasAttribute("data-mark-away")).toBe(true);
      corners = getComputedStyle(october(17)).borderRadius;
      for (const number of $$("tbody > [inert] [data-range-copy] > span")) {
        const { x, y } = number.getBoundingClientRect();
        const key = number.parentElement!.getAttribute("aria-label");
        const real = $$("table > tbody:not([inert]) > tr [data-date]").find(
          (cell) => cell.textContent === number.textContent && cell.getAttribute("aria-label") === key,
        );
        if (!real) continue;
        const place = real.firstElementChild!.getBoundingClientRect();
        expect(Math.abs(x - place.x) + Math.abs(y - place.y), number.textContent!).toBeLessThan(0.6);
      }
    });
    await rest();
    // The border of a last day has its corners from the start.
    expect(getComputedStyle(october(17)).borderRadius).toBe(corners);
    expect(october(17).getAttribute("style") ?? "").not.toContain("radius");
  });

  it("keeps the number over the mark where days have a z-index", async () => {
    sheet.textContent = `${BASE}${INNER}#stage td > div { position: relative; z-index: 2; } #stage tbody > div * { pointer-events: auto !important; }`;
    await mount({ defaultValue: STAY });
    await press(october(15));
    atStart(() => {
      for (const part of $$("tbody > [inert][style*='z-index: 9']")) {
        part.inert = false;
        const { left, top, width, height } = part.getBoundingClientRect();
        expect(document.elementFromPoint(left + width / 2, top + height / 2)?.closest("[data-range-copy]")).not.toBeNull();
      }
    });
    await rest();
  });

  describe("two days beside each other", () => {
    const BLUE = "rgb(0, 0, 255)";
    const PALE = "rgb(200, 220, 255)";
    const PAIRED = `${BASE}${INNER}#stage [data-selection-pair] { background: ${BLUE}; }`;
    const ground = (n: number) => getComputedStyle(october(n)).backgroundColor;
    /** How much of the common ground is seen in the first week with a band. */
    const joined = () => Number(getComputedStyle($$("tbody > [inert]:not([style*='z-index: 9']) > div > div > div:last-child")[0]!).opacity);
    /** Looks at every 10 ms of the way. */
    const watch = <T,>(look: () => T): T[] => {
      const all = document.getAnimations();
      const seen: T[] = [];
      for (const animation of all) animation.pause();
      for (let ms = 0; ms <= 400; ms += 10) {
        for (const animation of all) animation.currentTime = Math.min(ms, Number(animation.effect!.getComputedTiming().endTime) - 0.01);
        seen.push(look());
      }
      for (const animation of all) animation.play();
      return seen;
    };

    it("are one, and three or two in different weeks are not", async () => {
      sheet.textContent = PAIRED;
      await mount({ defaultValue: { start: "2026-10-07", end: "2026-10-08" } as never });
      expect([ground(7), ground(8)]).toEqual([BLUE, BLUE]);
      await press(october(11));
      await over(october(12));
      await rest();
      // Sunday and Monday.
      expect([ground(11), ground(12)]).toEqual([PALE, PALE]);
      await over(october(10));
      await rest();
      expect([ground(10), ground(11)]).toEqual([BLUE, BLUE]);
      await over(october(9));
      await rest();
      expect([ground(9), ground(10), ground(11)]).toEqual([PALE, PALE, PALE]);
      await over(october(11));
      await rest();
      expect($$("[data-selection-pair]")).toEqual([]);
    });

    it.each(["en-GB", "ar-EG"])("become one as they come together, and two again (%s)", async (locale) => {
      sheet.textContent = PAIRED;
      await mount({ locale, defaultValue: STAY, defaultFocusedValue: "2026-10-07" } as never);
      const days = locale === "ar-EG" ? [4, 5, 9] : [6, 7, 10];
      await press(october(days[0]!));
      await over(october(days[2]!));
      await rest();
      await over(october(days[1]!));
      const there = watch(() => ({ joined: joined(), gap: Math.abs(marks()[0]!.x - middle(october(days[0]!)).x) / 36 }));
      expect(there[0]!.joined).toBe(0);
      expect(there.at(-1)!.joined).toBeCloseTo(1, 1);
      // All of it at about one day, nothing from two on.
      for (const { joined, gap } of there) expect(Math.abs(joined - Math.min(1, Math.max(0, (2 - gap) * 1.25)))).toBeLessThan(0.12);
      await rest();
      expect([ground(days[0]!), ground(days[1]!)]).toEqual([BLUE, BLUE]);
      await over(october(days[2]!));
      const back = watch(joined);
      expect(back[0]).toBeCloseTo(1, 1);
      expect(back.at(-1)).toBe(0);
      back.reduce((before, now) => (expect(now).toBeLessThanOrEqual(before + 0.001), now));
      await rest();
      expect(ground(days[1]!)).toBe(PALE);
    });

    it("a first day alone comes as its mark, without a ground around it", async () => {
      sheet.textContent = PAIRED;
      await mount();
      await press(october(7));
      expect(marks()).toHaveLength(1);
      expect(bands()).toEqual([]);
      // Nor does the day show one of its own.
      expect(ground(7)).toBe("rgba(0, 0, 0, 0)");
      await rest();
      // The range goes on from it as before.
      await over(october(8));
      expect(bands()).toHaveLength(1);
      await rest();
      expect([ground(7), ground(8)]).toEqual([BLUE, BLUE]);
    });

    it("are not what is left of a range that leaves its week", async () => {
      sheet.textContent = PAIRED;
      await mount({ defaultValue: STAY });
      await press(october(15));
      expect(bands()).toHaveLength(1);
      expect(Math.max(...watch(joined))).toBe(0);
      expect(ground(15)).toBe("rgba(0, 0, 0, 0)");
      await rest();
    });

    it("stay as they were where the look says nothing about them", async () => {
      await mount({ defaultValue: STAY });
      await press(october(6));
      await over(october(7));
      expect($$("tbody > [inert]:not([style*='z-index: 9']) > div > div > div")).toHaveLength(1);
      await rest();
      expect([ground(6), ground(7)]).toEqual([PALE, PALE]);
    });
  });

  it("survives anything in any order", async () => {
    await mount({ defaultValue: STAY });
    let seed = 7;
    const next = (n: number) => (seed = (seed * 16807) % 2147483647) % n;
    for (let i = 0; i < 60; i++) {
      const kind = next(10);
      const days = $$("tbody:not([inert]) [data-date]:not([data-outside-month])");
      const one = days[next(days.length)]!;
      if (kind < 3) await press(one);
      else if (kind < 9) await over(one);
      else $(`button[slot=${next(2) ? "next" : "previous"}]`).click();
      await wait(next(90));
    }
    await rest();
    expect($$("#stage tbody").length).toBe(1);
    expect($$("tbody [style]").filter((element) => element.closest("tbody > tr"))).toEqual([]);
    expect(body().getAttribute("style")).toBeNull();
    for (const cell of $$("tbody [data-date]:not([data-outside-month])"))
      expect(cell.hasAttribute("data-selected"), cell.dataset.date).toBe(cell.parentElement!.getAttribute("aria-selected") === "true");
  });

  it.each(["mouse", "touch"])("an end pulled away and back leaves the range as it was (%s)", async (pointerType) => {
    const chosen = () => $$("tbody:not([inert]) [aria-selected=true] > [data-date]").map((cell) => cell.dataset.date!.slice(-2));
    await mount({ defaultValue: STAY });
    send(october(9), "pointerdown", { pointerType });
    for (const n of [8, 7, 8, 9]) {
      send(october(n), "pointerover", { pointerType });
      await settle();
    }
    send(october(9), "pointerup", { pointerType, buttons: 0 });
    await rest();
    expect(chosen()).toEqual(["06", "07", "08", "09"]);
    // Nothing is being chosen any more.
    await over(october(13));
    expect(chosen()).toEqual(["06", "07", "08", "09"]);
    // A press on an end that stays there begins a new range, as ever.
    await press(october(9));
    expect(chosen()).toEqual(["09"]);
    await rest();
  });

  it("an end under a finger is for the finger, the months stay", async () => {
    await mount({ defaultValue: STAY });
    const end = october(9);
    send(end, "pointerdown", { pointerType: "touch" });
    const box = end.getBoundingClientRect();
    for (let i = 1; i <= 5; i++) {
      end.dispatchEvent(
        new PointerEvent("pointermove", {
          bubbles: true,
          pointerId: 7,
          pointerType: "touch",
          isPrimary: true,
          buttons: 1,
          clientX: box.left - i * 12,
          clientY: box.top + 9,
        }),
      );
      await wait(16);
    }
    send(october(7), "pointerover", { pointerType: "touch" });
    await settle();
    expect($$("table > tbody[inert]").length).toBe(0);
    expect(october(7).parentElement!.getAttribute("aria-selected")).toBe("true");
    expect(october(9).parentElement!.getAttribute("aria-selected")).toBeNull();
    send(october(7), "pointerup", { pointerType: "touch", buttons: 0 });
    await rest();
    expect($("h2, h3").textContent).toContain("October");
  });

  it("changes at once when it is switched off, and leaves nothing behind", async () => {
    await mount({ defaultValue: STAY });
    options.isDisabled = true;
    await press(october(15));
    expect(parts().length).toBe(0);
    expect($$("[data-mark-away]").length).toBe(0);
    delete options.isDisabled;
    await over(october(20));
    expect(parts().length).toBeGreaterThan(0);
    options.isDisabled = true;
    await over(october(22));
    expect(isAtRest()).toBe(true);
    expect(october(22).getAttribute("data-selection-end")).toBe("true");
  });
});
