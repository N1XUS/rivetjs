// `@rivetjs/cdk/money-pots` in Chromium: a drop pulled, pressed, refused, sent back. No cent is lost on any way.
import { afterEach, describe, expect, it } from "vitest";
import { attachMoneyPots, potLevel, type MoneyPotsEvent, type MoneyPotsOptions } from "../money-pots/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});
const send = (target: EventTarget, type: string, x: number, y: number, pointerType = "touch") =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType, button: 0, buttons: 1 }),
  );

function mount(options: Partial<MoneyPotsOptions> = {}) {
  const pots = [
    { id: "trip", amount: 42000, goal: 80000 },
    { id: "rent", amount: 64000, goal: 90000 },
    { id: "rain", amount: 1500, goal: 50000 },
  ];
  host = document.createElement("div");
  host.innerHTML = `<div data-money-pots style="position:relative;width:390px;display:grid;grid-template-columns:repeat(3,1fr);gap:12px">
${pots
  .map(
    ({
      id,
    }) => `<button data-pot="${id}" aria-pressed="false" style="padding:0;border:0"><span data-pot-tank style="position:relative;display:block;height:212px;color:teal">
<i data-pot-water></i><canvas data-pot-canvas style="position:absolute;inset:0;width:100%;height:100%"></canvas></span><b data-pot-amount style="display:inline-block">0</b></button>`,
  )
  .join("")}
<span data-pots-drop style="position:absolute;left:0;top:0"><i data-pots-drop-body style="position:absolute;left:-32px;top:-32px;width:64px;height:64px"><b data-pots-drop-amount></b></i></span></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-money-pots]")!;
  const events: MoneyPotsEvent[] = [];
  const state = { pots, drop: 5000 };
  const controller = attachMoneyPots(root, {
    get pots() {
      return state.pots;
    },
    get drop() {
      return state.drop;
    },
    format: (amount) => String(amount / 100),
    describe: (id, amount) => `${id} ${amount}`,
    onEvent: (event) => events.push(event),
    ...options,
  });
  detach = () => controller.destroy();
  root.addEventListener("click", (event) => controller.press(event));
  root.addEventListener("keydown", (event) => controller.key(event));
  const pot = (id: string) => root.querySelector<HTMLElement>(`[data-pot="${id}"]`)!;
  const middle = (id: string) => {
    const box = pot(id).firstElementChild!.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + 100] as const;
  };
  const sum = () => Object.values(controller.amounts).reduce((all, amount) => all + amount, 0);
  return { root, controller, events, state, pot, middle, sum, drop: root.querySelector<HTMLElement>("[data-pots-drop]")! };
}

describe("money pots", () => {
  it("lets go for good with Escape while the finger still pulls, and gives nothing twice", async () => {
    const { controller, drop, events, pot, middle, sum } = mount();
    const [x, y] = middle("trip");
    const [toX, toY] = middle("rent");
    send(pot("trip"), "pointerdown", x, y);
    for (const share of [0.1, 0.3, 0.6]) send(window, "pointermove", x + (toX - x) * share, y + (toY - y) * share);
    expect(controller.held).toBe("trip");
    pot("trip").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    const falling = drop.getBoundingClientRect().left;
    send(window, "pointermove", toX, toY);
    expect(Math.abs(drop.getBoundingClientRect().left - falling)).toBeLessThan(12);
    send(window, "pointerup", toX, toY);
    await sleep(900);
    expect(controller.amounts).toEqual({ trip: 42000, rent: 64000, rain: 1500 });
    expect(events.filter(({ type }) => type === "move")).toEqual([]);
    expect(sum()).toBe(107500);
  });

  it("pulls a drop sideways, hangs above the finger, and falls where it is let go", async () => {
    const moves: unknown[] = [];
    const { root, controller, events, pot, middle, drop, sum } = mount({ onMove: (...move) => void moves.push(move) });
    const [x, y] = middle("trip");
    send(pot("trip").firstElementChild!, "pointerdown", x, y);
    send(window, "pointermove", x + 10, y);
    expect(controller.held).toBe("trip");
    expect(controller.amounts).toEqual({ trip: 37000, rent: 64000, rain: 1500 });
    expect(sum() + 5000).toBe(107500);
    const [toX] = middle("rent");
    send(window, "pointermove", toX, y - 60);
    await sleep(700);
    const at = drop.getBoundingClientRect();
    expect(at.left).toBeCloseTo(toX, 0);
    expect(at.top).toBeCloseTo(y - 60 - 26, 0);
    expect(pot("rent").hasAttribute("data-over")).toBe(true);
    send(window, "pointerup", toX, y - 60);
    await sleep(900);
    expect(controller.amounts).toEqual({ trip: 37000, rent: 69000, rain: 1500 });
    expect(events).toEqual([
      { type: "lift", from: "trip", amount: 5000 },
      { type: "move", from: "trip", to: "rent", amount: 5000 },
    ]);
    expect(moves).toEqual([["trip", "rent", 5000]]);
    expect(root.hasAttribute("data-held")).toBe(false);
    expect(pot("rent").querySelector("b")!.firstChild!.textContent).toBe("690");
    expect(pot("rent").getAttribute("aria-label")).toBe("rent 69000");
  });

  it("falls from the place where it is let go, floats up from under the water, is on the pointer of a mouse", async () => {
    const { controller, pot, middle, drop } = mount();
    const at = () => {
      const { left, top } = drop.getBoundingClientRect();
      return { left, top };
    };
    const tank = pot("rent").firstElementChild!.getBoundingClientRect();
    const [x, y] = middle("trip");
    /** Pulls a drop from the first pot to this place, lets go and looks at every frame until it is gone. */
    const letGo = async (toX: number, toY: number) => {
      send(pot("trip").firstElementChild!, "pointerdown", x, y, "mouse");
      send(window, "pointermove", x + 10, y, "mouse");
      send(window, "pointermove", toX, toY, "mouse");
      await sleep(600);
      expect(at().left).toBeCloseTo(toX, 0);
      expect(at().top).toBeCloseTo(toY, 0);
      send(window, "pointerup", toX, toY, "mouse");
      const seen = [at()];
      while (controller.held) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (controller.held) seen.push(at());
      }
      return seen;
    };
    const steps = (seen: { top: number }[]) => seen.slice(1).map(({ top }, n) => top - seen[n]!.top);

    // Off the middle and inside of the glass, above the water: straight down, never up first.
    const side = tank.left + tank.width * 0.7;
    const fall = await letGo(side, tank.top + 30);
    expect(fall.length).toBeGreaterThan(3);
    expect(Math.min(...steps(fall))).toBeGreaterThan(-0.5);
    for (const { left } of fall) expect(left).toBeCloseTo(side, 0);

    // Under the water: only up.
    const float = await letGo(side, tank.bottom - 20);
    expect(Math.max(...steps(float))).toBeLessThan(0.5);
    expect(float[0]!.top - float.at(-1)!.top).toBeGreaterThan(20);

    // Beside all pots: it is carried back, and the first picture is close to where it was.
    const away = await letGo(tank.left + tank.width / 2, tank.bottom + 150);
    expect(Math.abs(steps(away)[0]!)).toBeLessThan(40);
    await sleep(600);
    expect(controller.amounts).toEqual({ trip: 32000, rent: 74000, rain: 1500 });
  });

  it("leaves a movement up or down to the page, but not after a short rest", async () => {
    const { controller, pot, middle } = mount();
    const [x, y] = middle("trip");
    send(pot("trip"), "pointerdown", x, y);
    send(window, "pointermove", x + 2, y + 30);
    expect(controller.held).toBeUndefined();
    send(window, "pointercancel", x, y + 30);
    send(pot("trip"), "pointerdown", x, y);
    await sleep(260);
    expect(controller.held).toBe("trip");
    send(window, "pointermove", x, y + 40);
    send(window, "pointerup", x, y + 40);
    await sleep(700);
    expect(controller.amounts.trip).toBe(42000);
  });

  it("goes by presses, gives what there is, refuses an empty pot, and comes back with Escape", async () => {
    const { controller, events, pot, sum } = mount();
    pot("rain").click();
    expect(controller.held).toBe("rain");
    expect(pot("rain").getAttribute("aria-pressed")).toBe("true");
    // The second press does not wait for the first motion.
    pot("trip").click();
    await sleep(900);
    expect(controller.amounts).toEqual({ trip: 43500, rent: 64000, rain: 0 });
    pot("rain").click();
    expect(events.at(-1)).toEqual({ type: "refuse", from: "rain" });
    pot("rent").click();
    pot("rent").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await sleep(900);
    expect(events.at(-1)).toEqual({ type: "return", from: "rent", amount: 5000 });
    expect(sum()).toBe(107500);
  });

  it("flies back when the money could not be moved, unless the app has spoken", async () => {
    let fail: (error: Error) => void = () => {};
    const { controller, events, pot, state, sum } = mount({ onMove: () => new Promise((_, reject) => (fail = reject)) });
    pot("trip").click();
    pot("rent").click();
    await sleep(700);
    expect(controller.amounts.rent).toBe(69000);
    expect(pot("rent").hasAttribute("data-waiting")).toBe(true);
    fail(new Error("no"));
    await sleep(1600);
    expect(pot("rent").hasAttribute("data-waiting")).toBe(false);
    expect(events.at(-1)).toEqual({ type: "fail", from: "trip", to: "rent", amount: 5000 });
    expect(controller.amounts).toEqual({ trip: 42000, rent: 64000, rain: 1500 });
    pot("trip").click();
    pot("rent").click();
    await sleep(700);
    state.pots = [{ ...state.pots[0]!, amount: 40000 }, { ...state.pots[1]!, amount: 66000 }, state.pots[2]!];
    controller.refresh();
    fail(new Error("no"));
    await sleep(900);
    expect(controller.amounts).toEqual({ trip: 40000, rent: 66000, rain: 1500 });
    expect(sum()).toBe(107500);
  });

  it("comes to rest: no canvas, no frames, the level of the style sheet", async () => {
    const { pot, controller } = mount();
    controller.choose("trip");
    controller.choose("rent");
    await sleep(120);
    expect(pot("rent").firstElementChild!.hasAttribute("data-moving") || pot("trip").firstElementChild!.hasAttribute("data-moving")).toBe(true);
    await sleep(6000);
    expect(pot("rent").querySelector("[data-moving]")).toBeNull();
    expect(pot("trip").querySelector("[data-moving]")).toBeNull();
    expect(parseFloat(pot("rent").querySelector<HTMLElement>("[data-pot-water]")!.style.height)).toBeCloseTo(potLevel(69000, 90000) * 100, 2);
    let frames = 0;
    const real = window.requestAnimationFrame;
    window.requestAnimationFrame = (callback) => (frames++, real(callback));
    await sleep(200);
    window.requestAnimationFrame = real;
    expect(frames).toBe(0);
  });
});

describe("money pots of an app", () => {
  const potOf = (id: string, inner = "") => {
    const button = document.createElement("button");
    button.dataset.pot = id;
    button.innerHTML = inner;
    return button;
  };

  it("takes a pot that comes while a drop is in the air, and one whose elements were drawn anew", async () => {
    const { root, controller, state, pot, sum } = mount();
    controller.choose("trip");
    root.prepend(potOf("new", pot("trip").innerHTML));
    const fresh = potOf("rent", pot("rent").innerHTML);
    pot("rent").replaceWith(fresh);
    state.pots = [{ id: "new", amount: 0, goal: 10000 }, ...state.pots];
    controller.refresh();
    controller.choose("new");
    await sleep(900);
    expect(controller.amounts["new"]).toBe(5000);
    expect(sum()).toBe(107500);
    const [x, y] = middle(fresh);
    send(fresh.firstElementChild!, "pointerdown", x, y);
    send(window, "pointermove", x + 12, y);
    expect(controller.held).toBe("rent");
    expect(fresh.getAttribute("aria-pressed")).toBe("true");
    send(window, "pointerup", x + 12, y);
    await sleep(700);
    expect(fresh.querySelector("[data-pot-amount]")!.textContent).toBe("640");
  });
  const middle = (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + 100] as const;
  };

  it("puts a drop back when its pot goes away", async () => {
    const { controller, state, root, pot } = mount();
    controller.choose("trip");
    pot("trip").remove();
    state.pots = state.pots.slice(1);
    controller.refresh();
    await sleep(50);
    expect([controller.held, root.hasAttribute("data-held"), root.hasAttribute("data-falling")]).toEqual([undefined, false, false]);
    expect(controller.amounts).toEqual({ rent: 64000, rain: 1500 });
  });

  it("works without a tank, a text and a drop", async () => {
    const moves: unknown[] = [];
    const { root, controller } = mount({ onMove: (...move) => void moves.push(move) });
    detach!();
    root.replaceChildren(potOf("trip", "Trip"), potOf("rent", "Rent"));
    const again = attachMoneyPots(root, {
      pots: [
        { id: "trip", amount: 42000 },
        { id: "rent", amount: 64000 },
      ],
      drop: 2000,
      format: String,
      describe: (id, amount) => `${id} ${amount}`,
      onMove: (...move) => void moves.push(move),
    });
    detach = () => again.destroy();
    again.choose("trip");
    again.choose("rent");
    await sleep(900);
    expect(moves).toEqual([["trip", "rent", 2000]]);
    expect(root.textContent).toBe("TripRent");
    expect(root.firstElementChild!.getAttribute("aria-label")).toBe("trip 40000");
    expect(controller.held).toBe(undefined);
  });

  it("moves by itself, waits for the answer, and says how it went", async () => {
    let answer: ((isGood: boolean) => void) | undefined;
    const moves: unknown[] = [];
    const states: unknown[] = [];
    const { controller, events, pot } = mount({
      onMove: (...move) => {
        moves.push(move);
        return new Promise<void>((resolve, reject) => (answer = (isGood) => (isGood ? resolve() : reject(new Error("no")))));
      },
      onState: ({ held, waiting }) => void states.push([held, waiting]),
    });
    const first = controller.move("rent", "trip", 7000);
    await sleep(1500);
    expect(moves).toEqual([["rent", "trip", 7000]]);
    expect(controller.amounts).toEqual({ trip: 49000, rent: 57000, rain: 1500 });
    expect(pot("trip").hasAttribute("data-waiting")).toBe(true);
    expect(states[0]).toEqual(["rent", []]);
    expect(states.at(-1)).toEqual([undefined, ["trip", "rent"]]);
    answer!(true);
    expect(await first).toBe(true);
    expect(events.map(({ type }) => type)).toEqual(["move"]);
    const second = controller.move("rent", "trip");
    await sleep(1500);
    answer!(false);
    expect(await second).toBe(false);
    await sleep(1200);
    expect(controller.amounts).toEqual({ trip: 49000, rent: 57000, rain: 1500 });
    expect(await controller.move("rent", "rent")).toBe(false);
    expect(await controller.move("rent", "nobody")).toBe(false);
    const third = controller.move("rent", "trip");
    controller.key(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(await third).toBe(false);
  });

  it("leaves a disabled pot alone", async () => {
    const { controller, pot, root } = mount();
    (pot("rent") as HTMLButtonElement).disabled = true;
    controller.choose("rent");
    expect(controller.held).toBe(undefined);
    expect(await controller.move("trip", "rent")).toBe(false);
    const from = middle(pot("trip"));
    send(pot("trip"), "pointerdown", ...from);
    send(window, "pointermove", from[0] + 12, from[1]);
    const over = middle(pot("rent"));
    send(window, "pointermove", over[0], over[1]);
    await sleep(500);
    expect(root.querySelector("[data-over]")).toBe(null);
    send(window, "pointerup", over[0], over[1]);
    await sleep(900);
    expect(controller.amounts["trip"]).toBe(42000);
  });

  it("a refused move with a pot that has gone meanwhile changes nothing; the pots may go while a drop falls", async () => {
    let fail = (_: Error) => {};
    const { controller, events, middle, pot, root, state } = mount({ onMove: () => new Promise((_, reject) => (fail = reject)) });
    const moving = controller.move("trip", "rent", 5000);
    await sleep(900);
    state.pots = state.pots.filter(({ id }) => id !== "rent");
    pot("rent").remove();
    controller.refresh();
    const before = controller.amounts;
    fail(new Error("no"));
    await moving;
    await sleep(900);
    expect(controller.amounts).toEqual(before);
    expect(events.at(-1)!.type).toBe("fail");
    // A drop on its way when the component goes away.
    const [x, y] = middle("trip");
    const [toX] = middle("rain");
    send(pot("trip").firstElementChild!, "pointerdown", x, y);
    send(window, "pointermove", toX, y - 60);
    await sleep(200);
    send(window, "pointerup", toX, y - 60);
    controller.destroy();
    await sleep(700);
    expect(root.hasAttribute("data-held")).toBe(false);
  });
});
