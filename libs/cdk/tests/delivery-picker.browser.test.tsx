// `@rivetjs/cdk/delivery-picker` in Chromium: presses, a sliding finger, a wish that comes back, ways, the goal, forms, RTL keys.
import { afterEach, describe, expect, it } from "vitest";
import {
  attachDeliveryPicker,
  deliveryView,
  optionColumns,
  resolveDelivery,
  type DeliveryPickerOptions,
  type DeliveryValue,
  type DeliveryWay,
  type DeliveryWords,
} from "../delivery-picker/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const words: DeliveryWords = {
  included: "Included",
  full: "Full",
  free: "Free",
  freeDay: "Free",
  day: (date, price) => `${date} ${price}`,
  summary: (date, option) => `${date}, ${option}`,
  goalLeft: (amount) => `${amount} left`,
  goalReached: "Reached",
};
const DATES = ["2026-12-24", "2026-12-25", "2026-12-26", "2026-12-27", "2026-12-28"];
const door: DeliveryWay = {
  id: "door",
  label: "Door",
  days: DATES.map((date, i) => ({ date, price: 500 - i * 100, isClosed: i === 1, full: i === 2 ? ["am"] : [] })),
  options: [
    { id: "am", label: "Morning" },
    { id: "pm", label: "Evening", extra: 200 },
  ],
};
const shop: DeliveryWay = {
  ...door,
  id: "shop",
  label: "Shop",
  days: door.days.map((day) => ({ ...day, price: 150 })),
  options: [{ id: "corner", label: "Corner" }],
};

function mount(more: Partial<DeliveryPickerOptions> = {}, { dir = "ltr", scrolls = false, late = {} as Partial<DeliveryPickerOptions> } = {}) {
  const changes: [string, number][] = [];
  const ends: string[] = [];
  const text = (value: DeliveryValue) => `${value.way} ${value.date.slice(-2)} ${value.option}`;
  const options: DeliveryPickerOptions = {
    ways: [door, shop],
    value: { way: "door", date: DATES[0]!, option: "am" },
    words,
    currency: "EUR",
    locale: "en-US",
    isSilent: true,
    onChange: (value, price) => void changes.push([text(value), price]),
    onChangeEnd: (value) => void ends.push(text(value)),
    ...more,
  };
  const view = deliveryView(options, resolveDelivery(options.ways, options.value), options.words);
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>[data-delivery-days]{width:300px;touch-action:pan-y;overflow-x:auto}[data-track]{display:flex;position:relative}
[data-delivery-day]{position:relative;flex:0 0 ${scrolls ? 100 : 60}px;height:60px}[data-delivery-day] input{position:absolute;inset:0;margin:0;width:100%;height:100%;opacity:0}
[data-lit]{display:block;position:relative;width:300px;height:36px;overflow:clip}[data-delivery-circle]{display:grid;justify-items:center;transform:translateX(calc((var(--delivery-day) - 2) * 20%))}
[data-delivery-circle]>span{position:relative;width:36px;height:36px;border-radius:50%;overflow:clip}
[data-delivery-lit]{position:absolute;left:-132px;width:300px;display:grid;grid-template-columns:repeat(5,1fr);text-align:center;transform:translateX(calc((2 - var(--delivery-day)) * 20%))}</style>
<form><div data-delivery-picker style="--delivery-day:${view.days.findIndex((day) => day.isChosen)};--delivery-option-column:${view.options.findIndex((option) => option?.isChosen)}"><div data-delivery-goal><p data-delivery-goal-text>${view.goal}</p><div data-delivery-goal-bar style="--share:${view.goalShare}"></div></div>
<div data-delivery-days ${scrolls ? "data-scrolls" : ""}><div data-track>${view.days
    .map(
      (day) => `<label data-delivery-day><input type="radio" name="date" value="${day.date}" ${day.isChosen ? "checked" : ""} ${day.isOpen ? "" : "disabled"}>
<span data-delivery-old-column style="--old-share:${day.oldShare}"><s data-delivery-old ${day.old ? "data-shown" : ""}>${day.old}</s></span><span data-delivery-column style="--share:${day.share}"><span data-delivery-price>${day.price}</span></span>
<span data-delivery-weekday>${day.weekday}</span><span data-delivery-number>${day.number}</span></label>`,
    )
    .join(
      "",
    )}</div><span data-lit><span data-delivery-circle><span><span data-delivery-lit>${view.days.map((day) => `<i>${day.number}</i>`).join("")}</span></span></span></span></div>
<div data-delivery-options>${view.options
    .map(
      (
        option,
      ) => `<label data-delivery-option ${option ? "" : "data-none"}><input type="radio" name="option" value="${option?.id ?? ""}" ${option?.isChosen ? "checked" : ""}>
<span data-delivery-name>${option?.label ?? ""}</span><span data-delivery-detail>${option?.detail ?? ""}</span></label>`,
    )
    .join("")}<span data-delivery-mark style="display:block;width:20px;height:20px"></span></div>
<span data-delivery-summary>${view.summary}</span><span data-delivery-cost>${view.cost}</span><input type="hidden" name="way" data-delivery-value value="${view.value?.way ?? ""}">
<div role="status" data-delivery-status></div></div></form>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-delivery-picker]")!;
  Object.assign(options, late);
  const picker = attachDeliveryPicker(root, options);
  detach = () => picker.destroy();
  const get = (name: string) => root.querySelector<HTMLElement>(`[data-delivery-${name}]`)!;
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-delivery-${name}]`)];
  const radio = (name: string, i: number) => all(name)[i]!.querySelector("input")!;
  return { root, picker, options, changes, ends, get, all, radio, days: get("days"), text: () => (picker.value ? text(picker.value) : null) };
}

const pointer = (target: Element, type: string, x: number, more: PointerEventInit = {}) => {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    pointerId: 7,
    pointerType: "touch",
    isPrimary: true,
    button: 0,
    clientX: x,
    clientY: 40,
    buttons: 1,
    ...more,
  });
  target.dispatchEvent(event);
  return event;
};

describe("days and options", () => {
  it("chooses with a press and says it once", () => {
    const { radio, text, changes, ends, root } = mount();
    radio("day", 3).click();
    expect(text()).toBe("door 27 am");
    expect(root.style.getPropertyValue("--delivery-day")).toBe("3");
    radio("option", 1).click();
    expect(changes).toEqual([
      ["door 27 am", 200],
      ["door 27 pm", 400],
    ]);
    expect(ends).toEqual(["door 27 am", "door 27 pm"]);
    expect(root.style.getPropertyValue("--delivery-option-column")).toBe(String(1 % optionColumns(2)));
  });

  it("gives a wish back when the next day has it again", () => {
    const { radio, text, all } = mount();
    radio("day", 2).click();
    expect(text()).toBe("door 26 pm");
    expect(radio("option", 0).disabled).toBe(true);
    expect(all("option")[0]!.hasAttribute("data-full")).toBe(true);
    radio("day", 3).click();
    expect(text()).toBe("door 27 am");
    expect(radio("option", 0).checked).toBe(true);
  });

  it("never chooses a closed day or a taken option", () => {
    const { picker, text, changes } = mount();
    picker.chooseDay(DATES[1]!);
    picker.chooseDay("2030-01-01");
    picker.chooseDay(DATES[2]!);
    picker.chooseOption("am");
    expect(text()).toBe("door 26 pm");
    expect(changes.length).toBe(1);
  });

  it("does nothing while it is disabled", () => {
    const { days, picker, changes } = mount({ isDisabled: true });
    pointer(days, "pointerdown", 30);
    pointer(days, "pointermove", 200);
    pointer(days, "pointerup", 200);
    picker.chooseWay("shop");
    expect(changes).toEqual([]);
  });

  it("goes with the arrow keys the way the days run in RTL", () => {
    const { radio, text } = mount({}, { dir: "rtl" });
    radio("day", 0).focus();
    radio("day", 0).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", bubbles: true, cancelable: true }));
    expect(text()).toBe("door 26 pm");
    expect(document.activeElement).toBe(radio("day", 2));
    radio("day", 2).dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true, cancelable: true }));
    expect(text()).toBe("door 24 am");
  });
});

describe("a finger that slides", () => {
  const slide = (days: HTMLElement, dir: 1 | -1 = 1) => {
    const box = days.getBoundingClientRect();
    const at = (day: number) => (dir > 0 ? box.left + (day + 0.5) * 60 : box.right - (day + 0.5) * 60);
    return {
      at,
      down: () => pointer(days, "pointerdown", at(0)),
      to: (day: number) => pointer(days, "pointermove", at(day)),
      up: (day: number) => pointer(days, "pointerup", at(day)),
    };
  };

  it("passes the days, jumps closed ones, and tells the end once", () => {
    const { days, root, changes, ends, text } = mount();
    const finger = slide(days);
    finger.down();
    finger.to(0.3);
    finger.to(1);
    expect(root.hasAttribute("data-held")).toBe(true);
    expect(text()).toBe("door 24 am");
    finger.to(2);
    finger.to(3);
    finger.to(9);
    expect(ends).toEqual([]);
    finger.up(9);
    expect(changes.map(([value]) => value)).toEqual(["door 26 pm", "door 27 am", "door 28 am"]);
    expect(ends).toEqual(["door 28 am"]);
    expect(root.hasAttribute("data-held")).toBe(false);
  });

  it("goes back when the browser takes the finger", () => {
    const { days, text, ends } = mount();
    const finger = slide(days);
    finger.down();
    finger.to(3);
    expect(text()).toBe("door 27 am");
    pointer(days, "pointercancel", finger.at(3));
    expect(text()).toBe("door 24 am");
    expect(ends).toEqual([]);
  });

  it("follows the other way in RTL", () => {
    const { days, text } = mount({}, { dir: "rtl" });
    const finger = slide(days, -1);
    finger.down();
    finger.to(3);
    finger.up(3);
    expect(text()).toBe("door 27 am");
  });

  it("leaves a list that scrolls to the finger, and lets a mouse pull it", () => {
    const { days, text } = mount({}, { scrolls: true });
    pointer(days, "pointerdown", 250);
    pointer(days, "pointermove", 100);
    pointer(days, "pointerup", 100);
    expect(days.scrollLeft).toBe(0);
    pointer(days, "pointerdown", 250, { pointerType: "mouse" });
    pointer(days, "pointermove", 200, { pointerType: "mouse" });
    pointer(days, "pointermove", 150, { pointerType: "mouse" });
    // Counted from where the pull began, so nothing jumps.
    expect(days.scrollLeft).toBe(50);
    pointer(days, "pointerup", 150, { pointerType: "mouse" });
    expect(text()).toBe("door 24 am");
  });
});

describe("ways, the goal, the app", () => {
  it("keeps the day when the way changes, and its option for the way back", async () => {
    const { picker, radio, text, all, get } = mount();
    radio("day", 3).click();
    radio("option", 1).click();
    picker.chooseWay("shop");
    expect(text()).toBe("shop 27 corner");
    expect(get("value").getAttribute("value")).toBe("shop");
    // First out of sight, then the room closes.
    expect(all("option")[1]!.hasAttribute("data-none")).toBe(false);
    await sleep(160);
    expect(all("option")[1]!.hasAttribute("data-none")).toBe(true);
    picker.chooseWay("door");
    expect(text()).toBe("door 27 pm");
    await sleep(500);
    expect(get("summary").textContent).toContain("Evening");
  });

  /** Four places to pick up in two rows, two times in one; an option is 40 px high, one with a long name 60. */
  const rows = async () => {
    const lockers = ["North", "South", "East", "A very long name"].map((label, i) => ({ id: `l${i}`, label }));
    const mounted = mount({ ways: [{ ...shop, options: lockers }, door], value: { way: "shop", date: DATES[0]!, option: "l0" } });
    const style = document.createElement("style");
    style.textContent = `[data-delivery-options]{position:relative;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:8px;width:300px}
[data-delivery-option]{box-sizing:border-box;min-height:40px;overflow:hidden;font:14px/20px sans-serif}[data-delivery-option]:last-of-type{min-height:60px}
[data-delivery-option][data-none]{display:none}[data-delivery-mark]{position:absolute}[data-delivery-summary]{display:block}`;
    host!.append(style);
    await sleep(20);
    const top = () => mounted.get("summary").getBoundingClientRect().top - mounted.get("options").getBoundingClientRect().top;
    return { ...mounted, top };
  };
  const rest = (element: HTMLElement) => expect(element.getAttribute("style") ?? "").not.toMatch(/margin|height/);

  it("is as high as the chosen way needs, and what is below goes along", async () => {
    const { picker, get, all, top } = await rows();
    expect(Math.round(top())).toBe(128);
    picker.chooseWay("door");
    // Not a jump: what is below stands where it stood.
    expect(Math.abs(top() - 128)).toBeLessThan(3);
    const seen: number[] = [];
    for (let i = 0; i < 60; i++) {
      await sleep(16);
      seen.push(top());
    }
    expect(Math.max(...seen.map((value, i) => Math.abs(value - (seen[i - 1] ?? 128))))).toBeLessThan(30);
    expect(Math.round(seen.at(-1)!)).toBe(40);
    expect(all("option").map((label) => label.hasAttribute("data-none"))).toEqual([false, false, true, true]);
    [get("options"), ...all("option")].forEach(rest);
    picker.chooseWay("shop");
    expect(Math.abs(top() - 40)).toBeLessThan(3);
    expect(getComputedStyle(all("option")[3]!).opacity).toBe("0");
    expect(all("name")[3]!.textContent).toBe("A very long name");
    await sleep(900);
    expect(Math.round(top())).toBe(128);
    expect(getComputedStyle(all("option")[3]!).opacity).toBe("1");
    [get("options"), ...all("option")].forEach(rest);
  });

  it("turns back halfway, from where it is", async () => {
    const { picker, get, all, top } = await rows();
    picker.chooseWay("door");
    const seen: number[] = [];
    const times: number[] = [];
    const look = () => {
      seen.push(top());
      times.push(performance.now());
    };
    const frames = async (count: number) => {
      for (let i = 0; i < count; i++) {
        // After the picture is painted: what is seen, not what is about to be drawn.
        await new Promise(requestAnimationFrame);
        await sleep(0);
        look();
      }
    };
    while (top() > 100) await frames(1);
    picker.chooseWay("shop");
    await frames(6);
    // It slows down, stops and comes back: no step is longer than the spring goes in that time. A busy machine leaves pictures out, so
    // the time counts. One picture more, because a spring that is caught begins where it would be in the next one (`gestures/spring.ts`).
    const steps = seen.slice(1).map((value, i) => [Math.round(value - seen[i]!), Math.round(times[i + 1]! - times[i]!)] as const);
    const tooFar = steps.filter(([way, ms]) => Math.abs(way) > ((ms + 17) / 17) * 11);
    expect(tooFar, steps.join(" ")).toEqual([]);
    expect(Math.min(...seen)).toBeGreaterThan(50);
    picker.chooseWay("door");
    await sleep(60);
    picker.chooseWay("shop");
    await sleep(900);
    expect(Math.round(top())).toBe(128);
    expect(all("option").some((label) => label.hasAttribute("data-none"))).toBe(false);
    expect(all("option").every((label) => getComputedStyle(label).opacity === "1")).toBe(true);
    [get("options"), ...all("option")].forEach(rest);
  });

  it("does not jump when the sentence takes a line more or less", async () => {
    const long = { ...door, options: [door.options![0]!, { id: "pm", label: "Late in the evening, after the very last bus" }] };
    const { get, radio } = mount({ ways: [long] });
    const summary = get("summary");
    Object.assign(summary.style, { display: "block", width: "240px", font: "14px/20px sans-serif" });
    const bottom = () => get("cost").getBoundingClientRect().top - summary.getBoundingClientRect().top;
    const [low, lines] = [bottom(), summary.offsetHeight];
    radio("option", 1).click();
    const more = summary.offsetHeight - lines;
    expect(more).toBeGreaterThanOrEqual(20);
    expect(Math.abs(bottom() - low)).toBeLessThan(2);
    await sleep(900);
    expect(Math.abs(bottom() - low - more)).toBeLessThan(1);
    expect(summary.style.marginBottom).toBe("");
    radio("option", 0).click();
    expect(Math.abs(bottom() - low - more)).toBeLessThan(2);
    await sleep(900);
    expect(Math.abs(bottom() - low)).toBeLessThan(1);
  });

  it("fills the bar first and frees the days after it", async () => {
    const bag = { spent: 500 };
    const { picker, root, get, all, options } = mount({
      goal: 1000,
      get spent() {
        return bag.spent;
      },
    });
    Object.defineProperty(options, "spent", { get: () => bag.spent });
    bag.spent = 1000;
    picker.refresh();
    expect(get("goal-bar").style.getPropertyValue("--share")).toBe("1");
    expect(root.hasAttribute("data-free")).toBe(false);
    expect(picker.price).toBe(0);
    await sleep(1300);
    expect(root.hasAttribute("data-free")).toBe(true);
    expect(all("price")[0]!.textContent).toBe("Free");
    expect(all("old")[0]!.textContent).toBe("5.00");
    expect(all("old")[0]!.hasAttribute("data-shown")).toBe(true);
    expect(all("old")[1]!.hasAttribute("data-shown")).toBe(false);
    expect(all("column")[0]!.style.transform).toBe("");
    expect(get("cost").textContent).toBe("Free");
  });

  it("shows nothing of a free day before its turn, and never an old price in the colour of a free one", async () => {
    const { picker, root, all, options } = mount({ goal: 1000, spent: 500 });
    options.spent = 1000;
    picker.refresh();
    const [last, old, price] = [all("day")[4]!, all("old-column")[4]!, all("price")[4]!];
    // The pale column of the old price would shine through the one in front of it.
    expect(old.style.getPropertyValue("--old-share")).toBe("0");
    expect(old.getAnimations()).toEqual([]);
    while (!root.hasAttribute("data-free")) await sleep(5);
    // The days change one after another: this one comes last.
    expect(price.textContent).toBe("1.00");
    expect(last.hasAttribute("data-free")).toBe(false);
    await sleep(1300);
    expect(price.textContent).toBe("Free");
    expect(last.hasAttribute("data-free")).toBe(true);
    expect(all("day")[1]!.hasAttribute("data-free")).toBe(false);
    expect(Number(old.style.getPropertyValue("--old-share"))).toBeGreaterThan(0);
    expect(old.style.transform).toBe("");
    options.spent = 500;
    picker.refresh();
    await sleep(1300);
    expect(price.textContent).toBe("1.00");
    expect(last.hasAttribute("data-free")).toBe(false);
    expect(old.style.getPropertyValue("--old-share")).toBe("0");
  });

  it("begins with what the page shows when the app was faster", async () => {
    const { root, get, all, text, changes } = mount(
      { goal: 1000, spent: 500 },
      { late: { spent: 1000, value: { way: "door", date: DATES[3]!, option: "pm" } } },
    );
    expect(text()).toBe("door 27 pm");
    expect(root.style.getPropertyValue("--delivery-day")).toBe("3");
    expect(get("goal-bar").style.getPropertyValue("--share")).toBe("1");
    await sleep(1300);
    expect(root.hasAttribute("data-free")).toBe(true);
    expect(all("price")[0]!.textContent).toBe("Free");
    expect(get("cost").textContent).toBe("€2.00");
    expect(changes).toEqual([]);
  });

  it("changes nothing when it finds what it would write", () => {
    const { root } = mount({ goal: 1000, spent: 1000 });
    expect(root.getAnimations({ subtree: true })).toEqual([]);
    expect(root.innerHTML).not.toContain("transform");
  });

  it("says when the app takes the chosen day away", () => {
    const { picker, options, text, changes, ends } = mount();
    options.ways = [{ ...door, days: door.days.map((day, i) => ({ ...day, isClosed: i < 2 })) }, shop];
    picker.refresh();
    expect(text()).toBe("door 26 pm");
    expect(changes.length).toBe(1);
    expect(ends.length).toBe(1);
    picker.refresh();
    expect(changes.length).toBe(1);
  });

  it("shows what the app chose without telling it", () => {
    const { picker, text, changes, radio } = mount();
    picker.show({ way: "shop", date: DATES[4]!, option: "corner" });
    expect(text()).toBe("shop 28 corner");
    expect(radio("day", 4).checked).toBe(true);
    expect(changes).toEqual([]);
  });

  it("comes to rest without styles of its own, and speaks once", async () => {
    const { radio, get } = mount();
    radio("day", 2).click();
    radio("day", 3).click();
    await sleep(1500);
    expect(get("circle").style.transform).toBe("");
    expect(get("lit").style.transform).toBe("");
    expect(get("mark").style.transform).toBe("");
    expect(get("status").textContent).toBe("Sunday, Dec 27, Morning, €2.00");
  });

  it("the circle travels over dates that stand still, and nothing is cut on the main thread", async () => {
    const { radio, get, days } = mount();
    const middle = (element: Element) => {
      const box = element.getBoundingClientRect();
      return box.left + box.width / 2 - days.getBoundingClientRect().left;
    };
    const window = get("circle").firstElementChild!;
    const date = get("lit").children[3]!;
    expect(middle(window)).toBeCloseTo(30, 0);
    expect(middle(date)).toBeCloseTo(210, 0);
    radio("day", 3).click();
    await sleep(60);
    const between = middle(window);
    expect(between).toBeGreaterThan(32);
    expect(between).toBeLessThan(205);
    expect(middle(date)).toBeCloseTo(210, 0);
    const moving = [get("circle"), get("lit")].flatMap((element) => element.getAnimations());
    expect(moving).toHaveLength(2);
    for (const animation of moving) expect((animation.effect as KeyframeEffect).getKeyframes().every((frame) => frame.transform && !frame.clipPath)).toBe(true);
    await sleep(1200);
    expect(middle(window)).toBeCloseTo(210, 0);
    expect(middle(date)).toBeCloseTo(210, 0);
  });

  it("goes back with its form", async () => {
    const { radio, root, text } = mount();
    radio("day", 3).click();
    root.closest("form")!.reset();
    await sleep(20);
    expect(text()).toBe("door 24 am");
    expect(new FormData(root.closest("form")!).get("date")).toBe(DATES[0]);
  });

  it("works without the days, and with a face that has no number", () => {
    const { root, picker, options, all, text } = mount();
    picker.destroy();
    root.querySelector("[data-delivery-days]")!.remove();
    const plain = attachDeliveryPicker(root, options);
    detach = () => plain.destroy();
    const last = all("option")[1]!.querySelector("input")!;
    last.checked = true;
    last.dispatchEvent(new Event("change", { bubbles: true }));
    expect(plain.value?.option).toBe("pm");
    plain.chooseWay("shop");
    expect(plain.value).toEqual({ way: "shop", date: DATES[0], option: "corner" });
    expect(text()).toContain("door");
  });

  it("shows no date in the circle over a day that has none", () => {
    const { all, get, picker } = mount();
    all("day")[2]!.querySelector("[data-delivery-number]")!.remove();
    picker.refresh();
    picker.chooseDay(DATES[2]!);
    expect([...get("lit").children].map((element) => element.textContent)).toEqual(["24", "25", "", "27", "28"]);
  });

  it("leaves what an app has in a day or an option to the app", () => {
    const { all, days, changes } = mount();
    const button = document.createElement("button");
    all("day")[0]!.append(button);
    pointer(button, "pointerdown", 30);
    pointer(days, "pointermove", 60);
    pointer(days, "pointermove", 200);
    pointer(days, "pointerup", 200);
    expect(changes).toEqual([]);
    all("option")[0]!.insertAdjacentHTML("beforeend", "<input type=radio value=pm>");
    const own = all("option")[0]!.lastElementChild as HTMLInputElement;
    own.checked = true;
    own.dispatchEvent(new Event("change", { bubbles: true }));
    expect(changes).toEqual([]);
  });

  it("writes days and sentences the way an app wants them", async () => {
    const { picker, get, all, root } = mount({
      words: { ...words, closed: "none", said: (summary, cost) => `${summary} for ${cost}` },
      formatDay: (date, part) => (date === DATES[2] ? { weekday: "Today", number: "now", long: "Today" }[part] : undefined),
    });
    expect(all("price")[1]!.textContent).toBe("none");
    expect(all("weekday")[2]!.textContent).toBe("Today");
    expect(all("number")[2]!.textContent).toBe("now");
    expect(all("weekday")[3]!.textContent).toBe("Sun");
    picker.chooseDay(DATES[2]!);
    await sleep(900);
    expect(get("summary").textContent).toBe("Today, Evening");
    expect(all("day")[2]!.querySelector("input")!.getAttribute("aria-label")).toBe("Today €3.00");
    expect(root.querySelector("[data-delivery-status]")!.textContent).toBe("Today, Evening for €5.00");
  });

  it("tells the choice while the options are measured, so that content of an app is part of it", async () => {
    const { all, get, picker, options } = mount();
    for (const label of all("option")) label.style.display = "block";
    for (const label of all("option")) label.innerHTML = `${label.querySelector("input")!.outerHTML}<p style="margin:0;height:20px"></p>`;
    options.onValue = (value) => {
      for (const element of all("option")) element.querySelector("p")!.style.height = value.way === "shop" ? "80px" : "20px";
    };
    const heightOf = () => all("option")[0]!.getBoundingClientRect().height;
    const before = heightOf();
    picker.chooseWay("shop");
    expect(Math.abs(heightOf() - before)).toBeLessThan(4);
    await sleep(900);
    expect(heightOf()).toBeGreaterThan(before + 50);
    expect(get("options").getAttribute("style") ?? "").toBe("");
  });
});
