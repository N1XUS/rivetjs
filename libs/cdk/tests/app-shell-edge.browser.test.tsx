import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { attachEdge, type Edge } from "../app-shell/edge.ts";
import { addFades } from "../app-shell/fades.ts";
import { addFollowed } from "../app-shell/followed.ts";
import { addPanels } from "../app-shell/panels.ts";
import { createStage, type Stage } from "../app-shell/stage.ts";

const frames = (count: number): Promise<void> =>
  new Promise((done) => {
    const next = (left: number): void => void (left ? requestAnimationFrame(() => next(left - 1)) : done());
    next(count);
  });

/** A menu of any width that shuts to 56 px. Its words are laid out for the open width, a clip travels over them. */
const STYLES = `
  .e-root { --open: 240px; position: relative; width: 800px; height: 200px; overflow: hidden }
  .e-root [data-shell-menu] { position: absolute; inset: 0 auto 0 0; width: var(--open) }
  .e-root [data-clip] { position: absolute; inset: 0 0 0 auto; width: var(--open); overflow: hidden }
  .e-root [data-inner] { position: absolute; inset: 0 auto 0 0; width: var(--open) }
  .e-root [data-shell-page] { position: absolute; inset: 0 0 0 var(--open) }
  .e-root[data-closed] [data-shell-menu] { width: 56px }
  .e-root[data-closed] [data-inner] { left: calc(var(--open) - 56px) }
  .e-root[data-closed] [data-shell-page] { left: 56px }
  .e-root[data-closed] [data-shell-fade] { opacity: 0 }
  .e-root [data-shell-edge] { position: absolute; top: 0; bottom: 0; left: calc(var(--open) - 6px); width: 12px }
  .e-root[data-closed] [data-shell-edge] { left: 50px }`;

describe("app-shell edge", () => {
  let root: HTMLElement;
  let style: HTMLStyleElement;
  let stage: Stage;
  let edge: Edge;
  let ends: number[];
  const part = (name: string): HTMLElement => root.querySelector(`[${name}]`)!;
  const left = (element: HTMLElement): number => element.getBoundingClientRect().left - root.getBoundingClientRect().left;
  const right = (element: HTMLElement): number => left(element) + element.getBoundingClientRect().width;
  const isOpen = (): boolean => !root.hasAttribute("data-closed");
  const width = (): number => Number.parseFloat(root.style.getPropertyValue("--open"));
  const rested = async (): Promise<void> => {
    for (let i = 0; i < 120 && stage.film.isPlaying; i++) await frames(1);
    expect(stage.film.isPlaying).toBe(false);
  };

  /** Sends one event of a mouse at a place, counted from the left of the shell. */
  function mouse(type: string, x: number, buttons = 1): void {
    const from = root.getBoundingClientRect();
    const target = type === "pointerdown" ? part("data-shell-edge") : window;
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 1,
        isPrimary: true,
        pointerType: "mouse",
        buttons,
        clientX: from.left + x,
        clientY: 50,
      }),
    );
  }
  /** Presses a key on the edge. */
  const key = (name: string, shiftKey = false): boolean =>
    part("data-shell-edge").dispatchEvent(new KeyboardEvent("keydown", { key: name, shiftKey, bubbles: true, cancelable: true }));

  beforeEach(() => {
    ends = [];
    style = document.createElement("style");
    style.textContent = STYLES;
    root = document.createElement("div");
    root.className = "e-root";
    root.style.setProperty("--open", "240px");
    root.innerHTML = `<div data-shell-menu data-shell-follow="x width"><div data-clip data-shell-follow="x"><div data-inner data-shell-follow="x"><b data-shell-fade="words">Orders</b></div></div></div>
      <main data-shell-page data-shell-follow="x">Page</main><div data-shell-edge data-shell-follow="x" tabindex="0"></div>`;
    // The panel itself keeps its size: only what is in it travels.
    part("data-shell-menu").setAttribute("data-shell-follow", "x");
    document.body.append(style, root);
    stage = createStage(root);
    addFollowed(root, stage);
    addPanels(root, stage, isOpen);
    const no = () => false;
    addFades(root, stage, { words: isOpen, menu: isOpen, aside: no, menuOver: no, asideOver: no, asideOverBar: no });
    edge = attachEdge(part("data-shell-edge"), {
      root,
      stage,
      side: () => "right",
      limits: () => ({ closed: 56, least: 176, most: 340 }),
      canClose: () => true,
      isOpen,
      width,
      usual: () => 240,
      setWidth(value, isEnd) {
        root.style.setProperty("--open", `${value}px`);
        if (isEnd) ends.push(value);
      },
      setOpen: (open) => root.toggleAttribute("data-closed", !open),
    });
  });

  afterEach(() => {
    edge.destroy();
    stage.film.destroy();
    root.remove();
    style.remove();
  });

  it("stays under the hand from the widest to the icons, with the page beside it", async () => {
    mouse("pointerdown", 240);
    mouse("pointermove", 235);
    for (const x of [300, 400, 250, 180, 170, 120, 60, 40, 100, 175, 178, 260]) {
      mouse("pointermove", x);
      const wanted = Math.min(340, Math.max(56, x + 4));
      expect(left(part("data-shell-page"))).toBeCloseTo(wanted, 0);
      expect(left(part("data-shell-edge")) + 6).toBeCloseTo(wanted, 0);
      expect(right(part("data-clip"))).toBeCloseTo(wanted, 0);
      expect(left(part("data-inner"))).toBeCloseTo(0, 0);
    }
    mouse("pointerup", 260, 0);
    expect(ends).toEqual([264]);
    expect(isOpen()).toBe(true);
  });

  it("counts a whole pull that came before it", () => {
    const from = root.getBoundingClientRect().left;
    const early = (type: string, x: number): PointerEvent =>
      new PointerEvent(type, { pointerId: 1, isPrimary: true, pointerType: "mouse", buttons: type === "pointerup" ? 0 : 1, clientX: from + x, clientY: 50 });
    edge.press(early("pointerdown", 240));
    edge.follow(early("pointermove", 330));
    edge.follow(early("pointerup", 330));
    // Only the 4 pixels that tell a pull from a press are missing.
    expect(ends).toEqual([326]);
  });

  it("goes to the nearer side when it is let go between, and remembers its width", async () => {
    mouse("pointerdown", 240);
    mouse("pointermove", 235);
    mouse("pointermove", 90);
    await new Promise((done) => setTimeout(done, 120));
    const fade = part("data-shell-fade");
    expect(Number(getComputedStyle(fade).opacity)).toBeLessThan(0.5);
    mouse("pointerup", 90, 0);
    expect(left(part("data-shell-page"))).toBeCloseTo(94, 0);
    expect(isOpen()).toBe(false);
    await rested();
    expect(left(part("data-shell-page"))).toBe(56);
    expect(width()).toBe(240);
    expect(fade.style.opacity).toBe("");
    expect(part("data-shell-menu").hasAttribute("data-moving")).toBe(false);
  });

  it("opens from the icons and stays at the narrowest width when let go there", async () => {
    root.setAttribute("data-closed", "");
    stage.jump();
    mouse("pointerdown", 56);
    mouse("pointermove", 61);
    mouse("pointermove", 141);
    expect(left(part("data-shell-page"))).toBeCloseTo(137, 0);
    await new Promise((done) => setTimeout(done, 120));
    mouse("pointerup", 141, 0);
    await rested();
    expect(isOpen()).toBe(true);
    expect(left(part("data-shell-page"))).toBe(176);
  });

  it("listens to keys and a double click", async () => {
    const spoken = (): string | null => part("data-shell-edge").getAttribute("aria-valuenow");
    part("data-shell-edge").focus();
    expect(spoken()).toBe("240");
    key("ArrowRight");
    expect(width()).toBe(256);
    expect(spoken()).toBe("256");
    key("ArrowLeft", true);
    expect(width()).toBe(192);
    key("End");
    expect(width()).toBe(340);
    key("Home");
    expect(width()).toBe(176);
    key("ArrowLeft");
    expect(isOpen()).toBe(false);
    expect(spoken()).toBe("56");
    key("ArrowRight");
    expect(isOpen()).toBe(true);
    key("Enter");
    expect(isOpen()).toBe(false);
    part("data-shell-edge").dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    expect(isOpen()).toBe(true);
    expect(width()).toBe(240);
    await rested();
    expect(left(part("data-shell-page"))).toBe(240);
  });
});
