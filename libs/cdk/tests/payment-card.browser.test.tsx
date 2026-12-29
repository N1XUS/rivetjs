// `@rivetjs/cdk/payment-card` in Chromium: turned by a press, by a finger and by a throw; caught half way; frost; digits.
import { afterEach, describe, expect, it, vi } from "vitest";
import { attachPaymentCard, settleDigits, type PaymentCardOptions } from "../payment-card/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let detach: (() => void) | undefined;
afterEach(() => {
  detach?.();
  host?.remove();
});

const send = (target: EventTarget, type: string, x: number, y = 50) =>
  target.dispatchEvent(
    new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, isPrimary: true, pointerType: "touch", button: 0 }),
  );

function mount(options: Partial<PaymentCardOptions> = {}) {
  host = document.createElement("div");
  host.innerHTML = `<div data-payment-card><div data-card-stage style="width:320px;height:200px;perspective:1000px">
<div data-card-body style="height:200px;transform-style:preserve-3d">
<div data-card-face="front" style="position:absolute;inset:0"><span data-card-frost style="color:rgb(0,0,255)"></span></div>
<div data-card-face="back" style="position:absolute;inset:0;transform:rotateY(180deg);visibility:hidden"><span data-card-frost style="color:rgb(0,0,255)"></span><button>Copy</button></div>
</div></div></div>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-payment-card]")!;
  const stage = root.querySelector<HTMLElement>("[data-card-stage]")!;
  const body = root.querySelector<HTMLElement>("[data-card-body]")!;
  const log: string[] = [];
  const word = (isBack: boolean) => (isBack ? "back" : "front");
  const card = attachPaymentCard(root, {
    onAim: (isBack) => log.push(`aim ${word(isBack)}`),
    onTurn: (isBack) => log.push(`turn ${word(isBack)}`),
    onRest: (isBack) => log.push(`rest ${word(isBack)}`),
    ...options,
  });
  detach = () => card.destroy();
  stage.addEventListener("click", (event) => card.press(event));
  const seen = () => [...root.querySelectorAll<HTMLElement>("[data-card-face]")].filter((face) => getComputedStyle(face).visibility === "visible").length;
  const face = (name: string) => getComputedStyle(root.querySelector(`[data-card-face="${name}"]`)!).visibility;
  return { card, root, stage, body, log, face, seen };
}

describe("payment card", () => {
  it("turns on a press, tells where it goes first, and lies level at the end", async () => {
    const { card, stage, body, log, face } = mount();
    stage.click();
    expect(log).toEqual(["aim back"]);
    await sleep(60);
    expect(card.isBack).toBe(false);
    expect(face("back")).toBe("hidden");
    await sleep(1600);
    expect(log).toEqual(["aim back", "turn back", "rest back"]);
    expect([card.angle, card.isBack, face("front"), face("back")]).toEqual([180, true, "hidden", "visible"]);
    expect(body.style.transform).toBe("rotateY(180deg) rotateX(0deg)");
    root(stage).querySelector("button")!.click();
    expect(log).toHaveLength(3);
    stage.click();
    await sleep(1700);
    expect(log.slice(3)).toEqual(["aim front", "turn front", "rest front"]);
    // A full turn later the numbers start over.
    expect(card.angle).toBe(0);
  });

  it("goes back from where it is when it is pressed again on the way", async () => {
    const { card, stage, log } = mount();
    stage.click();
    // Early: its speed must not carry it over the edge.
    await sleep(40);
    const caught = card.angle;
    expect(caught).toBeGreaterThan(5);
    stage.click();
    expect(card.angle).toBeGreaterThanOrEqual(caught - 1);
    await sleep(1600);
    expect(card.angle).toBe(0);
    expect(log).toEqual(["aim back", "aim front", "rest front"]);
  });

  it("follows a finger from where it was taken, shows the back over the edge, and rests on the nearer face", async () => {
    const { card, stage, log, body } = mount();
    send(stage, "pointerdown", 100);
    send(window, "pointermove", 110);
    expect(card.angle).toBe(0);
    send(window, "pointermove", 210, 150);
    expect(card.angle).toBeCloseTo(62);
    expect(body.style.transform).toMatch(/rotateX\(-12deg\)/);
    send(window, "pointermove", 280, 150);
    expect(card.isBack).toBe(true);
    expect(log).toEqual(["aim back", "turn back"]);
    await sleep(120);
    send(window, "pointermove", 280, 150);
    send(window, "pointerup", 280, 150);
    // The click that follows a throw is not a press.
    stage.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
    await sleep(1600);
    expect([card.angle, body.style.transform]).toEqual([180, "rotateY(180deg) rotateX(0deg)"]);
    expect(log).toEqual(["aim back", "turn back", "rest back"]);
  });

  it("spins further when it is thrown", async () => {
    const { card, stage, log } = mount();
    send(stage, "pointerdown", 40);
    for (let x = 50; x <= 260; x += 42) {
      send(window, "pointermove", x);
      await sleep(12);
    }
    send(window, "pointerup", 260);
    await sleep(100);
    expect(card.angle).toBeGreaterThan(170);
    await sleep(2400);
    expect(log.filter((entry) => entry.startsWith("turn")).length).toBeGreaterThan(1);
    expect(card.angle % 180).toBe(0);
  });

  it("leaves an up and down movement to the page", () => {
    const { card, stage, log } = mount();
    send(stage, "pointerdown", 100, 50);
    send(window, "pointermove", 102, 90);
    send(window, "pointermove", 180, 120);
    expect([card.angle, log.length]).toEqual([0, 0]);
  });

  it("grows frost on both faces, melts it, and has it at once when it was frozen before", async () => {
    const { card, root } = mount();
    const canvases = () => [...root.querySelectorAll("canvas")];
    const covered = (canvas: HTMLCanvasElement) => {
      const { data } = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height);
      let count = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i]) count++;
      return count;
    };
    expect(canvases()).toHaveLength(0);
    card.freeze(true, false);
    await sleep(250);
    const early = covered(canvases()[0]!);
    await sleep(1200);
    const [front, back] = canvases();
    const full = covered(front!);
    expect(early).toBeGreaterThan(0);
    expect(full).toBeGreaterThan(early * 1.5);
    expect(covered(back!)).toBe(full);
    card.freeze(false, false);
    await sleep(700);
    await vi.waitFor(() => expect(canvases()).toHaveLength(0), { timeout: 3000 });
    card.freeze(true, true);
    expect(covered(canvases()[0]!)).toBeGreaterThan(full * 0.95);
  });

  it("leaves a press on a control of the app alone", () => {
    const { stage, log } = mount();
    const face = stage.querySelector("[data-card-face]")!;
    for (const markup of [
      "<a href='#x'>Link</a>",
      "<select></select>",
      "<label>Label</label>",
      "<span role='button'>Button</span>",
      "<b contenteditable>Text</b>",
    ]) {
      face.insertAdjacentHTML("beforeend", markup);
      (face.lastElementChild as HTMLElement).click();
    }
    expect(log).toEqual([]);
  });

  it("does without a face or the whole card, and finds them when they come", async () => {
    const { root, stage, face } = mount();
    detach!();
    const back = root.querySelector('[data-card-face="back"]')!;
    const at = back.parentElement!;
    back.remove();
    stage.remove();
    const rests: boolean[] = [];
    const card = attachPaymentCard(root, { onRest: (isBack) => rests.push(isBack) });
    detach = () => card.destroy();
    card.freeze(true, true);
    card.turn(true);
    await sleep(1600);
    expect(rests).toEqual([true]);
    at.append(back);
    root.append(stage);
    card.turn(false);
    await sleep(1600);
    card.turn(true);
    await sleep(1600);
    expect([face("front"), face("back")]).toEqual(["hidden", "visible"]);
    send(stage, "pointerdown", 100);
    send(stage, "pointermove", 150);
    expect(root.hasAttribute("data-dragging")).toBe(true);
    send(stage, "pointerup", 150);
  });

  it("settles digits from left to right and keeps the length", async () => {
    host = document.createElement("div");
    document.body.append(host);
    settleDigits(host, "4000 0012 3456 2841", false);
    expect(host.textContent).toMatch(/^\d{4} \d{4} \d{4} \d{4}$/);
    await sleep(300);
    expect(host.textContent!.slice(0, 4)).toBe("4000");
    expect(host.textContent).toHaveLength(19);
    await sleep(700);
    expect(host.textContent).toBe("4000 0012 3456 2841");
    settleDigits(host, "318", false);
    settleDigits(host, "•••", true);
    await sleep(60);
    expect(host.textContent).toBe("•••");
  });
});

const root = (stage: Element) => stage.closest<HTMLElement>("[data-payment-card]")!;
