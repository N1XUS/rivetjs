// `@rivetjs/cdk/ticket-stub` in Chromium: tearing from either corner, letting go early, the promise behind the stamp, a refused
// ticket, keys, a resting finger, and that a falling part neither lengthens nor clips.
import { afterEach, describe, expect, it } from "vitest";
import { attachTicketStub, type TicketStubController, type TicketStubOptions } from "../ticket-stub/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let ticket: TicketStubController | undefined;
afterEach(() => {
  ticket?.destroy();
  host?.remove();
});

const CSS = `[data-ticket-stub]{position:relative;width:272px;margin:40px}
[data-ticket-main]{height:224px;background:#ddd}[data-ticket-part]{display:block;width:100%;height:92px;border:0;background:#bbb;touch-action:none}
[data-state=waiting] [data-ticket-main],[data-state=used] [data-ticket-main]{transform:translateY(36px)}
[data-ticket-stamp]{visibility:hidden}[data-state=used] [data-ticket-stamp]{visibility:visible}
[data-torn] [data-ticket-part]{visibility:hidden}`;

function mount(options: TicketStubOptions = {}, around = "") {
  host = document.createElement("div");
  host.innerHTML = `<style>${CSS}</style><div style="${around}"><div data-ticket-stub><div data-ticket-main tabindex="-1">Main<span data-ticket-stamp>Used</span></div>
<button data-ticket-part>Tear</button><div data-ticket-status></div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-ticket-stub]")!;
  const states: string[] = [];
  let torn = 0;
  ticket = attachTicketStub(root, {
    usedMessage: "Used",
    waitingMessage: "Checking",
    errorMessage: "Again",
    ...options,
    onTear: () => (torn++, options.onTear?.()),
    onStateChange: (state, error) => {
      states.push(state);
      options.onStateChange?.(state, error);
    },
  });
  const part = root.querySelector<HTMLElement>("[data-ticket-part]")!;
  part.addEventListener("click", (event) => void (event.detail === 0 && ticket!.tear()));
  const box = part.getBoundingClientRect();
  return {
    root,
    part,
    box,
    states,
    main: root.querySelector<HTMLElement>("[data-ticket-main]")!,
    status: () => root.querySelector("[data-ticket-status]")!.textContent,
    torn: () => torn,
  };
}
const send = (target: EventTarget, type: string, x: number, y: number): void => {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 7,
      isPrimary: true,
      button: 0,
      buttons: 1,
      clientX: x,
      clientY: y,
      pointerType: "touch",
    }),
  );
};
/** A finger that goes from `x`, `y` in the part by `dx`, `dy`. Still down at the end. */
async function pull(part: HTMLElement, x: number, y: number, dx: number, dy: number, steps = 12) {
  const box = part.getBoundingClientRect();
  send(part, "pointerdown", box.left + x, box.top + y);
  for (let i = 1; i <= steps; i++) {
    send(window, "pointermove", box.left + x + (dx * i) / steps, box.top + y + (dy * i) / steps);
    await sleep(8);
  }
  return (cancel = false) => send(window, cancel ? "pointercancel" : "pointerup", box.left + x + dx, box.top + y + dy);
}
const turnOf = (element: HTMLElement): number => {
  const { a, b } = new DOMMatrixReadOnly(getComputedStyle(element).transform);
  return (Math.atan2(b, a) * 180) / Math.PI;
};

describe("ticket stub", () => {
  it("opens at the corner that is pulled, the far corner is the hinge", async () => {
    const { part, box, root } = mount();
    let up = await pull(part, 30, 50, 0, 60);
    expect(turnOf(part)).toBeLessThan(-3);
    // The far corner stays where it was.
    expect(part.getBoundingClientRect().right).toBeLessThan(box.right + 22);
    up(true);
    await sleep(700);
    expect(Math.abs(turnOf(part))).toBeLessThan(0.2);
    expect(root.dataset.state).toBe("whole");
    up = await pull(part, 240, 50, 0, 60);
    expect(turnOf(part)).toBeGreaterThan(3);
    up(true);
  });

  it("let go early it goes back and nothing is called; past the last hole it is off, once", async () => {
    const { part, root, states, torn } = mount();
    let up = await pull(part, 30, 50, 0, 50, 20);
    await sleep(120);
    up();
    await sleep(700);
    expect([root.dataset.state, torn()]).toEqual(["whole", 0]);
    up = await pull(part, 30, 50, 0, 170);
    expect(torn()).toBe(0);
    up();
    await sleep(50);
    expect(states).toEqual(["waiting", "used"]);
    await sleep(900);
    expect(torn()).toBe(1);
    expect(root.hasAttribute("data-torn")).toBe(true);
    expect(getComputedStyle(part).position).toBe("static");
  });

  it("the loose part stays under the finger, inside a transformed box too", async () => {
    const { part } = mount({}, "transform: translate(10px, 5px)");
    const up = await pull(part, 30, 50, 0, 116);
    const box = part.getBoundingClientRect();
    send(window, "pointermove", box.left + 60, box.top + 200);
    const loose = part.getBoundingClientRect();
    expect(getComputedStyle(part).position).toBe("fixed");
    send(window, "pointermove", box.left + 80, box.top + 240);
    // It turns a little with the way aside.
    expect(part.getBoundingClientRect().top - loose.top).toBeCloseTo(40, -0.7);
    up(true);
  });

  it("no box cuts it off, and the page does not get longer when it falls", async () => {
    const { part, root } = mount({}, "overflow: hidden; height: 380px");
    const height = document.documentElement.scrollHeight;
    const up = await pull(part, 30, 50, 0, 200);
    const box = part.getBoundingClientRect();
    expect(document.elementFromPoint(box.left + 60, box.bottom - 30)).toBe(part);
    expect(box.bottom - 30).toBeGreaterThan(root.parentElement!.getBoundingClientRect().bottom);
    up();
    await sleep(300);
    expect(document.documentElement.scrollHeight).toBe(height);
  });

  it("a new ticket while the loose part is in the hand uses nothing", async () => {
    const { root, part, torn, states } = mount();
    const up = await pull(part, 30, 50, 0, 170);
    ticket!.reset();
    up();
    await sleep(600);
    expect([root.dataset.state, torn(), states]).toEqual(["whole", 0, []]);
    expect(getComputedStyle(part).position).toBe("static");
  });

  it("waits for the promise before the stamp; the main part stays where the state has it", async () => {
    let done!: () => void;
    const { root, status, main } = mount({ onTear: () => new Promise<void>((resolve) => (done = resolve)) });
    ticket!.tear();
    await sleep(1100);
    expect([root.dataset.state, status()]).toEqual(["waiting", "Checking"]);
    done();
    await sleep(20);
    expect([root.dataset.state, status()]).toEqual(["used", "Used"]);
    await sleep(900);
    expect(new DOMMatrixReadOnly(getComputedStyle(main).transform).m42).toBe(36);
    expect(main.getAnimations()).toHaveLength(0);
  });

  it("a refused ticket is whole again, says so, has the focus back and can be torn again", async () => {
    let isGood = false;
    const { root, part, status, states } = mount({ onTear: () => (isGood ? undefined : Promise.reject(new Error("no"))) });
    part.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    part.focus();
    ticket!.tear();
    await sleep(1200);
    expect([root.dataset.state, status()]).toEqual(["failed", "Again"]);
    expect(document.activeElement).toBe(part);
    expect(part.matches(":focus-visible")).toBe(true);
    expect(part.inert).toBe(false);
    await sleep(700);
    expect(getComputedStyle(part).visibility).toBe("visible");
    expect(Math.abs(turnOf(part))).toBeLessThan(0.2);
    isGood = true;
    ticket!.tear();
    await sleep(1200);
    expect(states).toEqual(["waiting", "failed", "waiting", "used"]);
  });

  it("a key tears it, a tap does not, a finger that rests does", async () => {
    const { part, root, torn } = mount();
    const box = part.getBoundingClientRect();
    send(part, "pointerdown", box.left + 40, box.top + 40);
    send(window, "pointerup", box.left + 40, box.top + 40);
    part.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    await sleep(500);
    expect([root.dataset.state, torn()]).toEqual(["whole", 0]);
    // Half a hold: it opens, then goes back.
    send(part, "pointerdown", box.left + 40, box.top + 40);
    await sleep(900);
    expect(Math.abs(turnOf(part))).toBeGreaterThan(1);
    send(window, "pointerup", box.left + 40, box.top + 40);
    await sleep(800);
    expect([root.dataset.state, torn()]).toEqual(["whole", 0]);
    send(part, "pointerdown", box.left + 40, box.top + 40);
    await sleep(1800);
    expect(torn()).toBe(1);
    // The finger is still down: it has nothing in its hand.
    send(window, "pointermove", box.left + 90, box.top + 90);
    send(window, "pointerup", box.left + 90, box.top + 90);
    expect(torn()).toBe(1);
    ticket!.reset();
    part.focus();
    part.click();
    await sleep(1200);
    expect(torn()).toBe(2);
  });

  it("a new ticket forgets what the old one was waiting for", async () => {
    let refuse!: () => void;
    const { root, part, status } = mount({ onTear: () => new Promise<void>((_, reject) => (refuse = () => reject(new Error("no")))) });
    ticket!.tear();
    await sleep(1100);
    ticket!.reset();
    refuse();
    await sleep(50);
    expect([root.dataset.state, status()]).toEqual(["whole", ""]);
    expect(getComputedStyle(part).visibility).toBe("visible");
    expect(root.hasAttribute("data-torn")).toBe(false);
  });

  it("confirmed from outside it tears without asking, and disabled it stays whole", async () => {
    const { root, torn } = mount({ isDisabled: true });
    ticket!.tear();
    await sleep(600);
    expect(root.dataset.state).toBe("whole");
    ticket!.destroy();
    host!.remove();
    const second = mount();
    ticket!.tear({ isConfirmed: true });
    await sleep(1200);
    expect([second.root.dataset.state, second.torn(), torn()]).toEqual(["used", 0, 0]);
  });

  it("used somewhere else it tears also while nobody may tear it", async () => {
    const { root, torn } = mount({ isDisabled: true });
    ticket!.tear({ isConfirmed: true });
    await sleep(1200);
    expect([root.dataset.state, torn()]).toEqual(["used", 0]);
  });

  it("says why it was refused", async () => {
    const seen: unknown[] = [];
    const reason = new Error("Sold twice");
    const { status } = mount({
      onTear: () => Promise.reject(reason),
      errorMessage: (error) => (error as Error).message,
      onStateChange: (state, error) => seen.push([state, error]),
    });
    ticket!.tear();
    await sleep(1200);
    expect(status()).toBe("Sold twice");
    expect(seen).toEqual([
      ["waiting", undefined],
      ["failed", reason],
    ]);
  });
});
