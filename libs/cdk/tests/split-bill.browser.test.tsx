// `@rivetjs/cdk/split-bill` in Chromium: a line dragged, keys, people who join and leave, another total. The parts always add up.
import { afterEach, describe, expect, it } from "vitest";
import { attachSplitBill, splitBillPose, type SplitBillOptions, type SplitBillValue } from "../split-bill/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const PEOPLE = ["you", "mia", "noor", "kai"];
const send = (target: EventTarget, type: string, x: number) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 20, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0 }),
  );
const sum = (value: SplitBillValue) => Object.values(value).reduce((all, amount) => all + amount, 0);

function mount(options: Partial<SplitBillOptions> = {}, first?: SplitBillValue, dir = "ltr") {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<div data-split-bill style="width:412px"><b data-split-total>86.40</b>
<div data-split-bar style="position:relative;height:90px;container-type:inline-size;direction:ltr">
${PEOPLE.map((id) => `<div data-split-part="${id}" style="position:absolute;inset:0;overflow:hidden;border-radius:18px;transform-origin:100% 50%"><i data-split-fill style="position:absolute;inset:0;border-radius:18px;background:teal"></i></div><i data-split-photo="${id}" style="position:absolute;left:0;top:50%;width:44px;height:44px"></i>`).join("")}
${PEOPLE.slice(1)
  .map((id) => `<div data-split-handle="${id}" role="slider" tabindex="0" style="position:absolute;left:0;top:0;bottom:0;width:44px"></div>`)
  .join("")}</div>
${PEOPLE.map((id) => `<button data-split-person="${id}" aria-pressed="true"><span data-split-amount style="display:inline-block">21.60</span></button>`).join("")}</div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-split-bill]")!;
  const live: SplitBillValue[] = [];
  const done: SplitBillValue[] = [];
  const refused: string[] = [];
  const state = { total: 8640, people: PEOPLE };
  const split = attachSplitBill(
    root,
    {
      get total() {
        return state.total;
      },
      get people() {
        return state.people;
      },
      format: (amount) => (amount / 100).toFixed(2),
      handleLabel: (a, b) => `Between ${a} and ${b}`,
      handleText: (a, x, b, y) => `${a} ${x}, ${b} ${y}`,
      onChange: (value) => live.push(value),
      onChangeEnd: (value) => done.push(value),
      onRefuse: (id) => refused.push(id),
      ...options,
    },
    first,
  );
  detach = () => split.destroy();
  root.addEventListener("click", (event) => split.press(event));
  root.addEventListener("keydown", (event) => split.key(event));
  const of = (part: string, id: string) => root.querySelector<HTMLElement>(`[data-split-${part}="${id}"]`)!;
  const middle = (id: string) => {
    const box = of("handle", id).getBoundingClientRect();
    return box.left + box.width / 2 - root.getBoundingClientRect().left;
  };
  const text = (id: string) => of("person", id).firstElementChild!.firstChild!.textContent;
  const drag = async (id: string, by: number) => {
    send(of("handle", id), "pointerdown", 200);
    send(window, "pointermove", 203);
    send(window, "pointermove", 203 + by / 2);
    send(window, "pointermove", 203 + by);
  };
  return { root, split, live, done, refused, state, of, middle, text, drag };
}
const key = (target: Element, name: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));

describe("split bill", () => {
  it("a held line stays with its two people when somebody before them goes", async () => {
    const { split, state, drag, of } = mount();
    await drag("kai", 30);
    state.people = PEOPLE.filter((id) => id !== "you");
    for (const name of ["part", "person"]) of(name, "you").remove();
    of("handle", "mia").remove();
    split.refresh();
    const { mia } = split.value as Record<string, number>;
    send(window, "pointermove", 240);
    send(window, "pointermove", 260);
    const value = split.value as Record<string, number>;
    expect(value["mia"]).toBe(mia);
    expect(value["noor"]!).toBeGreaterThan(value["kai"]!);
    expect(Object.values(value).reduce((all, one) => all + one, 0)).toBe(8640);
    send(window, "pointerup", 260);
  });

  it("stands still when the sum becomes nothing under the finger", async () => {
    const { split, state, root, drag } = mount();
    await drag("mia", 30);
    state.total = 0;
    split.refresh();
    send(window, "pointermove", 260);
    send(window, "pointerup", 260);
    await sleep(700);
    expect(root.innerHTML).not.toContain("NaN");
    state.total = 8640;
    split.refresh();
    await sleep(700);
    expect(Object.values(split.value as Record<string, number>).reduce((all, one) => all + one, 0)).toBe(8640);
  });

  it("moves the line with the finger, and only the two beside it pay differently", async () => {
    const { split, live, done, middle, drag, text, of } = mount();
    const start = middle("mia");
    expect(start).toBeCloseTo(102, 0);
    await drag("mia", 60);
    expect(middle("mia") - start).toBeCloseTo(60, 0);
    const { you, mia, noor, kai } = split.value as Record<string, number>;
    expect([noor, kai]).toEqual([2160, 2160]);
    expect(you).toBe(3460);
    expect(you! + mia!).toBe(4320);
    expect(live.length).toBe(2);
    expect(done).toEqual([]);
    send(window, "pointerup", 263);
    expect(done).toEqual([split.value]);
    await sleep(700);
    expect(text("you")).toBe("34.60");
    expect(of("handle", "mia").getAttribute("aria-valuetext")).toBe("you 3460, mia 860");
    expect(of("handle", "mia").getAttribute("aria-label")).toBe("Between you and mia");
  });

  it("sticks to the middle, leaves everybody something, and always adds up", async () => {
    const { split, drag } = mount({}, { you: 3000, mia: 1320, noor: 2160, kai: 2160 });
    // 8.40 to the middle are 38.9 pixels.
    await drag("mia", -40);
    expect(split.value.you).toBe(2160);
    send(window, "pointermove", -900);
    expect(split.value.you).toBe(90);
    expect(split.value.mia).toBe(4320 - 90);
    expect(sum(split.value)).toBe(8640);
  });

  it("goes with the keys, out of the middle too", async () => {
    const { split, of, done } = mount();
    const line = of("handle", "noor");
    key(line, "ArrowRight");
    expect([split.value.mia, split.value.noor]).toEqual([2260, 2060]);
    key(line, "ArrowLeft");
    key(line, "PageDown");
    expect(split.value.mia).toBe(1660);
    key(line, "Home");
    expect(split.value.mia).toBe(90);
    expect(done).toHaveLength(4);
  });

  it("closes the gap when somebody leaves, makes room when they come, and never loses the last one", async () => {
    const { split, of, refused, middle } = mount();
    of("person", "mia").click();
    expect(split.value).toEqual({ you: 2880, noor: 2880, kai: 2880 });
    expect(of("person", "mia").getAttribute("aria-pressed")).toBe("false");
    await sleep(90);
    const between = middle("noor");
    expect(between).toBeGreaterThan(138);
    expect(between).toBeLessThan(205);
    await sleep(900);
    expect(of("part", "mia").style.visibility).toBe("hidden");
    expect(of("handle", "mia").hasAttribute("inert")).toBe(true);
    expect(of("handle", "noor").getAttribute("aria-label")).toBe("Between you and noor");
    expect(middle("noor")).toBeCloseTo(136.7, 0);
    of("person", "mia").click();
    expect(split.value).toEqual({ you: 2160, mia: 2160, noor: 2160, kai: 2160 });
    for (const id of ["you", "mia", "noor", "kai"]) of("person", id).click();
    expect(split.value).toEqual({ kai: 8640 });
    expect(refused).toEqual(["kai"]);
  });

  it("shares another total by the same parts and comes back to the same cents", () => {
    const { split, state, live } = mount({}, { you: 3001, mia: 1319, noor: 2161, kai: 2159 });
    state.total = 9504;
    split.refresh();
    expect(sum(split.value)).toBe(9504);
    expect(live).toHaveLength(1);
    state.total = 8640;
    split.refresh();
    expect(split.value).toEqual({ you: 3001, mia: 1319, noor: 2161, kai: 2159 });
    split.refresh();
    expect(live).toHaveLength(2);
    split.even();
    expect(split.value).toEqual({ you: 2160, mia: 2160, noor: 2160, kai: 2160 });
  });

  it("runs the other way in a right to left page", async () => {
    const { split, drag, of } = mount({}, undefined, "rtl");
    await drag("mia", -60);
    expect(split.value.you).toBe(3460);
    send(window, "pointerup", 143);
    key(of("handle", "mia"), "ArrowRight");
    expect(split.value.you).toBe(3360);
  });

  it("finds the size of the pictures when it was woken before it was on screen", async () => {
    const { root, split, of } = mount();
    split.destroy();
    root.style.display = "none";
    const again = attachSplitBill(root, { total: 8640, people: PEOPLE, format: String, handleLabel: () => "", handleText: () => "" });
    detach = () => again.destroy();
    expect(of("photo", "mia").style.transform).toMatch(/scale\(1\)$/);
    root.style.display = "";
    root.style.width = "160px";
    await sleep(60);
    // (160 - 12) / 4 - 14 of 44.
    expect(of("photo", "mia").style.transform).toMatch(/scale\(0\.5\d*\)$/);
  });

  it("moves the color, whatever else stands in a part", async () => {
    const { split, root, of } = mount();
    split.destroy();
    of("part", "mia").insertAdjacentHTML("afterbegin", "<em>Paid</em>");
    const again = attachSplitBill(root, { total: 8640, people: PEOPLE, format: String, handleLabel: () => "", handleText: () => "" });
    detach = () => again.destroy();
    again.even();
    await sleep(900);
    expect(root.querySelector("em")!.style.transform).toBe("");
    expect(of("part", "mia").querySelector<HTMLElement>("[data-split-fill]")!.style.transform).toContain("translateX");
  });

  it("gives one person an amount, and the others share the rest as before", async () => {
    const { split, live, done } = mount({}, { you: 4320, mia: 2160, noor: 2160 });
    split.setAmount("mia", 2640);
    expect(split.value).toEqual({ you: 4000, mia: 2640, noor: 2000 });
    expect([live.length, done.length]).toEqual([1, 1]);
    split.setAmount("kai", 640);
    expect(split.value.kai).toBe(640);
    expect(sum(split.value)).toBe(8640);
    split.setAmount("you", 99999);
    expect(split.value).toEqual({ you: 8640, mia: 0, noor: 0, kai: 0 });
    split.setAmount("you", 8637);
    expect(split.value).toEqual({ you: 8637, mia: 1, noor: 1, kai: 1 });
    split.setAmount("nobody", 5);
    split.setAmount("you", NaN);
    expect(split.value.you).toBe(8637);
  });

  it("lets people come and go while it runs", async () => {
    const { split, root, state, of, drag, live } = mount({}, { you: 4320, mia: 2160, noor: 2160 });
    for (const part of ["part", "photo", "handle", "person"]) of(part, "kai").remove();
    state.people = ["you", "mia", "noor"];
    split.refresh();
    expect(split.value).toEqual({ you: 4320, mia: 2160, noor: 2160 });
    expect(live).toHaveLength(0);
    // The one who paid the most is taken away: the others pay it as they shared the rest.
    for (const part of ["part", "photo", "person"]) of(part, "you").remove();
    state.people = ["mia", "noor"];
    split.refresh();
    expect(split.value).toEqual({ mia: 4320, noor: 4320 });
    expect(of("handle", "mia").inert).toBe(true);
    root
      .querySelector("[data-split-bar]")!
      .insertAdjacentHTML(
        "beforeend",
        `<div data-split-part="ada"><i data-split-fill></i></div><i data-split-photo="ada"></i><div data-split-handle="ada" style="position:absolute;left:0;width:44px;height:90px"></div>`,
      );
    root.insertAdjacentHTML("beforeend", `<button data-split-person="ada"><span data-split-amount style="display:inline-block">0.00</span></button>`);
    state.people = ["mia", "noor", "ada"];
    split.refresh();
    expect([of("person", "ada").getAttribute("aria-pressed"), of("handle", "ada").inert]).toEqual(["false", true]);
    of("person", "ada").click();
    await sleep(900);
    expect(split.value).toEqual({ mia: 2880, noor: 2880, ada: 2880 });
    expect(of("person", "ada").textContent).toContain("28.80");
    await drag("ada", 30);
    send(window, "pointerup", 233);
    expect(split.value.noor).toBeGreaterThan(2880);
  });

  it("does without a bar, a list or a total", () => {
    const { split, root } = mount();
    split.destroy();
    const only = (keep: string) => {
      const part = document.createElement("div");
      part.append(...[...root.querySelectorAll(keep)].map((element) => element.cloneNode(true)));
      const alone = attachSplitBill(part, { total: 900, people: PEOPLE, format: String, handleLabel: () => "", handleText: () => "" });
      alone.toggle("kai");
      alone.even();
      alone.refresh();
      expect(alone.value).toEqual({ you: 300, mia: 300, noor: 300 });
      alone.destroy();
    };
    only("[data-split-person]");
    only("[data-split-bar]");
    only("nothing");
    detach = undefined;
  });

  it("writes places a server can write too", () => {
    const pose = splitBillPose([1, 1], 300);
    expect(pose.parts[0]!.transform).toBe("translateX(calc(-50% + -2px)) scaleX(1)");
    expect(pose.fills[0]!.transform).toBe("translateX(calc(50% + 2px))");
    expect(pose.parts[1]!.transform).toBe("translateX(calc(0% + 0px)) scaleX(1)");
    expect(pose.fills[1]!.transform).toBe("translateX(calc(50% + 2px))");
    expect(pose.handles[1]!.transform).toBe("translateX(calc(50cqi + 0px - 50%))");
    expect(pose.photos[0]!.transform).toMatch(/scale\(1\)$/);
  });
});
