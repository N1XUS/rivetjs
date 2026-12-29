// DatePicker / DateRangePicker whose panel comes out of the field (`motion` of the popover) and whose parts change with motion.
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { openFromField } from "../../ui/src/utils/field-motion.ts";
import { Button } from "../button/index.tsx";
import { Calendar, RangeCalendar } from "../calendar/index.tsx";
import { DateInput, DateSegment } from "../date-field/index.tsx";
import { DatePicker, DateRangePicker } from "../date-picker/index.tsx";
import { Dialog } from "../dialog/index.tsx";
import { Group } from "../group/index.tsx";
import { Popover } from "../popover/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(5);
  }
};
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const field = () => all(".rv-Group")[0]!;
const button = () => all(".rv-Group .rv-Button")[0]!;
const panel = () => all(".rv-Popover")[0];
const part = (type: string, at = 0) => all(`.rv-Group [data-type=${type}]`)[at]!;
const shown = (element: HTMLElement) =>
  [...element.childNodes]
    .filter((node) => node.nodeType === 3)
    .map((node) => node.nodeValue)
    .join("");
const moves = (element: HTMLElement) => element.getAnimations({ subtree: true }).length > 0;
const isOpen = () => panel()?.dataset.placement && !document.querySelector("[data-exiting]") && !panel()!.getAnimations({ subtree: true }).length;
const day = (label: string) => all("[role=button]").find((cell) => (cell.getAttribute("aria-label") ?? "").includes(label))!;
const face = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height, getComputedStyle(element).opacity, getComputedStyle(element).visibility].join();
};
const key = (name: string, more = {}) => {
  const target = document.activeElement!;
  target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...more }));
  target.dispatchEvent(new KeyboardEvent("keyup", { key: name, bubbles: true, cancelable: true, ...more }));
};

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});

const start = async (picker: () => unknown) => {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<style>.rv-Popover { background: white; border-radius: 20px; padding: 12px } .rv-Group { display: inline-flex; width: 260px; padding: 8px 12px }
      .rv-Group .rv-Button { margin-left: auto; width: 24px; height: 24px }</style>`,
  );
  render(() => <div style={{ position: "absolute", left: "60px", top: "40px" }}>{picker() as never}</div>);
  await flush();
};
const Single = () => (
  <DatePicker aria-label="Date" defaultValue="2026-08-01">
    <Group>
      <DateInput>{(segment) => <DateSegment segment={segment} />}</DateInput>
      <Button>+</Button>
    </Group>
    <Popover motion={openFromField}>
      <Dialog>
        <Calendar />
      </Dialog>
    </Popover>
  </DatePicker>
);

describe("a date picker", () => {
  it("opens out of its field, which stays as it is; the picked day changes, month and year stay in place", async () => {
    await start(Single);
    const before = face(field());
    button().focus();
    button().click();
    await until(() => panel()?.getAnimations({ subtree: true }).length);
    expect(face(field())).toBe(before);
    await until(isOpen);
    expect(panel()!.dataset.motion).toBe("true");
    expect(panel()!.getBoundingClientRect().left).toBeCloseTo(field().getBoundingClientRect().left, 0);
    day("August 15, 2026").click();
    await until(() => shown(part("day")) === "15");
    expect(moves(part("day"))).toBe(true);
    expect(moves(part("month"))).toBe(false);
    expect(moves(part("year"))).toBe(false);
    expect(face(field())).toBe(before);
    await until(() => !panel());
    await until(() => !moves(field()));
    await wait(20);
    expect(part("day").childElementCount).toBe(0);
    expect(part("day").textContent).toBe("15");
    expect(document.activeElement).toBe(button());
  });

  it("changes at once what is typed", async () => {
    await start(Single);
    button().click();
    await until(isOpen);
    key("Escape");
    await until(() => !panel());
    part("day").focus();
    key("ArrowUp");
    await flush();
    expect(part("day").textContent).toBe("2");
    expect(moves(part("day"))).toBe(false);
  });

  it("opens from the field with keys, moves the day and gives the focus back without waiting", async () => {
    await start(Single);
    part("day").focus();
    key("ArrowDown", { altKey: true });
    await until(() => panel()?.contains(document.activeElement));
    expect(isOpen()).toBeFalsy();
    key("ArrowRight");
    key("Enter");
    await until(() => part("day").textContent === "2");
    await until(() => field().contains(document.activeElement));
    await until(() => !panel());
  });
});

describe("a date range picker", () => {
  it("moves the parts of both dates that changed", async () => {
    await start(() => (
      <DateRangePicker aria-label="Trip" defaultValue={{ start: "2026-08-01", end: "2026-08-05" }}>
        <Group>
          <DateInput slot="start">{(segment) => <DateSegment segment={segment} />}</DateInput>
          <DateInput slot="end">{(segment) => <DateSegment segment={segment} />}</DateInput>
          <Button>+</Button>
        </Group>
        <Popover motion={openFromField}>
          <Dialog>
            <RangeCalendar />
          </Dialog>
        </Popover>
      </DateRangePicker>
    ));
    button().click();
    await until(isOpen);
    day("August 10, 2026").click();
    await flush();
    day("August 12, 2026").click();
    await until(() => shown(part("day", 1)) === "12");
    expect([moves(part("day")), moves(part("day", 1)), moves(part("month", 1))]).toEqual([true, true, false]);
    await until(() => !panel());
    await until(() => !moves(field()));
    expect([part("day").textContent, part("day", 1).textContent]).toEqual(["10", "12"]);
  });
});
