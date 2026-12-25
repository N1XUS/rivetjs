// `@rivetjs/cdk/order-tracker` in Chromium: the way of the parcel, several steps at once, a new way, the window, notes, the spoken line.
import { afterEach, describe, expect, it } from "vitest";
import { attachOrderTracker, orderView, type OrderNote, type OrderState } from "../order-tracker/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const at = (time: string) => `2026-12-29T${time}:00+01:00`;
const notes: OrderNote[] = [
  { time: at("07:10"), text: "Left the warehouse" },
  { time: at("06:00"), text: "Packed" },
];
const base: OrderState = {
  locale: "en-GB",
  timeZone: "Europe/Berlin",
  steps: ["Packed", "Sent", "Nearby", "Home"].map((label) => ({ id: label.toLowerCase(), label })),
  step: null,
  title: "Packing",
  window: [at("12:00"), at("17:00")],
  promised: [at("12:00"), at("17:00")],
  notes,
};

function mount(first: OrderState = base) {
  const view = orderView(first);
  host = document.createElement("div");
  host.innerHTML = `<div data-order-tracker data-parcel="${view.parcel}" data-status="${view.status}" style="width:356px"><h3 data-order-title>${view.title}</h3><p data-order-detail>${view.detail.replace("–", "\u2009–\u2009")}</p>
<div data-order-road style="position:relative"><div data-order-tile style="width:56px;height:56px"></div><span data-order-line style="display:block;width:300px;height:4px"></span>
<ol>${view.labels.map((label, i) => `<li data-order-stop ${i <= view.reached ? "data-reached" : ""}><span data-order-label>${label}</span></li>`).join("")}</ol></div>
<div data-order-axis style="--order-from:${view.axis!.from};--order-to:${view.axis!.to}"><div data-order-window style="height:28px"></div><div data-order-marks>${view.axis!.marks.map((mark) => `<span style="--at:${mark.at}">${mark.text}</span>`).join("")}</div></div>
<ul>${[0, 1, 2]
    .map(
      (i) =>
        `<li data-order-note ${view.notes[i] ? "" : "data-none"} style="height:30px"><time datetime="${view.notes[i]?.dateTime ?? ""}">${view.notes[i]?.time ?? ""}</time><span data-order-text>${view.notes[i]?.text ?? ""}</span></li>`,
    )
    .join("")}</ul><div role="status" data-order-status></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-order-tracker]")!;
  const tracker = attachOrderTracker(root);
  detach = () => tracker.destroy();
  const get = (name: string) => root.querySelector<HTMLElement>(`[data-order-${name}]`)!;
  const all = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-order-${name}]`)];
  const reached = () => all("stop").filter((stop) => stop.hasAttribute("data-reached")).length;
  return { root, get, all, reached, show: (more: Partial<OrderState>) => tracker.show(orderView({ ...first, ...more })) };
}

describe("the road", () => {
  it("turns a stop on when the parcel is there", async () => {
    const { root, get, reached, all, show } = mount({ ...base, step: "packed" });
    show({ step: "nearby" });
    expect(get("road").style.getPropertyValue("--order-place")).toBe("0.6667");
    expect(reached()).toBe(1);
    expect(all("stop")[2]!.getAttribute("aria-current")).toBe("step");
    expect(root.dataset.parcel).toBe("packed");
    await sleep(1800);
    expect(reached()).toBe(3);
    expect(get("tile").style.transform).toBe("");
    expect(get("line").style.transform).toBe("");
  });

  it("opens the parcel after it has stopped, also from the first stop", async () => {
    const { root, show } = mount();
    show({ step: "home" });
    expect(root.dataset.parcel).toBe("packed");
    await sleep(900);
    expect(root.dataset.parcel).toBe("delivered");
  });

  it("does not open it when the news changed on the way", async () => {
    const { root, show, get } = mount({ ...base, step: "nearby" });
    show({ step: "home" });
    await sleep(100);
    show({ step: "home", status: "failed", steps: base.steps.map((step) => (step.id === "home" ? { ...step, label: "Shop" } : step)) });
    await sleep(900);
    expect(root.dataset).toMatchObject({ parcel: "packed", status: "failed" });
    expect(get("road").textContent).toContain("Shop");
  });

  it("rides back for a new try", async () => {
    const { reached, show, get } = mount({ ...base, step: "home", status: "failed" });
    show({ step: "sent", status: "onTime" });
    await sleep(1800);
    expect(reached()).toBe(2);
    expect(get("road").style.getPropertyValue("--order-place")).toBe("0.3333");
  });
});

describe("the window and the notes", () => {
  it("writes its places at once and its marks only when they change", async () => {
    const { root, get, show } = mount();
    const mark = get("marks").firstElementChild;
    show({ window: [at("13:35"), at("14:30")] });
    expect(get("axis").style.getPropertyValue("--order-from")).not.toBe("");
    expect(root.hasAttribute("data-close")).toBe(true);
    expect(get("marks").firstElementChild).toBe(mark);
    await sleep(1200);
    expect(get("window").style.clipPath).toBe("");
    show({ window: [at("20:00"), at("22:00")] });
    expect(get("marks").firstElementChild).not.toBe(mark);
    show({ window: null });
    expect(get("axis").hasAttribute("data-none")).toBe(true);
  });

  it("moves the notes down for a new one and leaves the rest alone", () => {
    const { all, show } = mount();
    const text = () => all("text").map((element) => element.textContent);
    show({ notes: [{ time: at("13:15"), text: "40 minutes later", isProblem: true }, ...notes] });
    expect(text()).toEqual(["40 minutes later", "Left the warehouse", "Packed"]);
    expect(all("note").map((row) => row.hasAttribute("data-problem"))).toEqual([true, false, false]);
    expect(all("note").every((row) => row.getAnimations().length === 1)).toBe(true);
    for (const row of all("note")) for (const animation of row.getAnimations()) animation.cancel();
    show({ title: "Nearby", notes: [{ time: at("13:15"), text: "40 minutes later", isProblem: true }, ...notes] });
    expect(all("note").every((row) => row.getAnimations().length === 0)).toBe(true);
  });

  it("says where it is once, with the last words", async () => {
    const { root, get, show } = mount();
    // The page has other spaces around the dash, as another browser would write them.
    show({});
    expect(root.getAnimations({ subtree: true })).toEqual([]);
    await sleep(500);
    expect(get("status").textContent).toBe("");
    show({ title: "On the way" });
    show({ title: "Nearby", detail: "4 stops before you" });
    expect(get("status").textContent).toBe("");
    await sleep(600);
    expect(get("status").textContent).toBe("Nearby. 4 stops before you");
    expect(get("title").textContent).toContain("Nearby");
  });
});
