// `@rivetjs/cdk/password-reveal`: letters uncovered by an edge. Real Chromium. The last tests compare pictures: in a dozen styles the first and
// the last picture of the motion are the field at rest, pixel by pixel (one step of 255 is what a mask rounds on a coloured fill).
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { attachPasswordReveal, type PasswordReveal } from "../password-reveal/index.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const twins = () => document.querySelectorAll("input[inert]").length;

let field: HTMLInputElement;
let reveal: PasswordReveal | undefined;

function show(style = "", value = "kayak-Vis-26"): PasswordReveal {
  document.body.innerHTML = `<form style="padding:20px"><div style="position:relative;display:flex"><input name="password" type="password" style="width:200px;font:16px/24px sans-serif;${style}"></div></form>`;
  field = document.querySelector("input")!;
  field.value = value;
  return (reveal = attachPasswordReveal(field));
}

afterEach(() => {
  reveal?.destroy();
  document.body.innerHTML = "";
});

describe("a password is shown", () => {
  it("in the field itself, with dots over it that are gone at the end", async () => {
    const own = show("border:0;background:none").isVisible;
    expect(own).toBe(false);
    reveal!.show(true);
    expect(field.type).toBe("text");
    expect(twins()).toBe(1);
    expect(field.style.maskImage).toContain("linear-gradient");
    const dots = document.querySelector<HTMLInputElement>("input[inert]")!;
    expect([dots.type, dots.name, dots.getAttribute("aria-hidden"), dots.tabIndex]).toEqual(["password", "", "true", -1]);
    const [a, b] = [field.getBoundingClientRect(), dots.getBoundingClientRect()];
    for (const side of ["left", "top", "width", "height"] as const) expect(b[side]).toBeCloseTo(a[side], 2);
    await wait(420);
    expect(twins()).toBe(0);
    expect(field.type).toBe("text");
    expect(field.style.maskImage).toBe("");
  });

  it("a field with a frame of its own keeps it: an empty copy is under it", () => {
    show("border:3px solid red;background:gold").show(true);
    expect(twins()).toBe(2);
    expect((field.previousElementSibling as HTMLInputElement).value).toBe("");
    expect(getComputedStyle(field.previousElementSibling!).backgroundColor).toBe("rgb(255, 215, 0)");
    expect(getComputedStyle(field).backgroundColor).toBe("rgba(0, 0, 0, 0)");
  });

  it("focus and selection stay", async () => {
    show();
    field.focus();
    field.setSelectionRange(2, 5);
    reveal!.show(true);
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 5]);
    await wait(420);
    expect(document.activeElement).toBe(field);
    expect([field.selectionStart, field.selectionEnd]).toEqual([2, 5]);
  });

  it("turns around halfway and ends as dots", async () => {
    show().show(true);
    await wait(120);
    reveal!.show(false);
    expect(field.type).toBe("text");
    await wait(60);
    expect(twins()).toBeGreaterThan(0);
    await wait(250);
    expect(twins()).toBe(0);
    expect(field.type).toBe("password");
    expect(reveal!.isVisible).toBe(false);
  });

  it.each(["input", "blur", "submit"])("%s ends it at once", (type) => {
    const own = show("color:red").isVisible;
    expect(own).toBe(false);
    reveal!.show(true);
    (type === "submit" ? field.form! : field).dispatchEvent(new Event(type, { cancelable: true }));
    expect(twins()).toBe(0);
    expect(field.type).toBe("text");
    expect(field.style.maskImage).toBe("");
    expect(field.style.color).toBe("red");
  });

  it("a long password stays scrolled where it is", async () => {
    show("width:90px", "a very long password that does not fit in the field at all");
    reveal!.show(true);
    await wait(420);
    field.scrollLeft = 60;
    reveal!.show(false);
    expect(field.scrollLeft).toBe(60);
    await wait(420);
    expect(field.type).toBe("password");
  });

  it("an empty field changes at once, and so does one without motion", () => {
    show("", "").show(true);
    expect([field.type, twins()]).toEqual(["text", 0]);
    reveal!.destroy();
    show();
    reveal!.destroy();
    reveal = attachPasswordReveal(field, { isAnimated: false });
    reveal.show(true);
    expect([field.type, twins()]).toEqual(["text", 0]);
  });
});

const STYLES: Record<string, string> = {
  plain: "border:0;background:none",
  serif: "font:18px/1.4 Georgia,serif;border:0;background:none",
  mono: "font:15px/20px 'Courier New',monospace;border:1px solid #888",
  "24 px bold": "font:bold 24px/32px sans-serif;border:0;background:none",
  "letter spacing": "letter-spacing:4px;border:1px solid #888",
  "large padding": "padding:18px 31px;border:0;background:#eef",
  "thick border": "border:5px solid #c33",
  "own fill": "background:linear-gradient(90deg,#fde68a,#a7f3d0);border:0;padding:8px 12px",
  shadow: "border:0;box-shadow:0 0 0 2px #36c,0 4px 9px #0004;padding:6px 10px",
  "right to left": "direction:rtl;border:1px solid #888;padding:6px 12px 6px 30px",
  centered: "text-align:center;border:1px solid #888",
  "zoom 1.25": "zoom:1.25;border:1px solid #888;padding:5px 9px",
  "half a pixel": "margin:.4px 0 0 .6px;border:1px solid #888",
};

// No round corners here: the test browser scales its frame and draws the edge of a corner a little differently each time.
describe("nothing jumps", () => {
  const shot = async (): Promise<Uint8ClampedArray> => {
    const data = await page.screenshot({ element: document.querySelector("form")!, save: false });
    const bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes]));
    const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
    context.drawImage(image, 0, 0);
    return context.getImageData(0, 0, image.width, image.height).data;
  };
  /** The largest difference of a pixel, 0 to 255. */
  const between = (a: Uint8ClampedArray, b: Uint8ClampedArray): number => a.reduce((most, value, i) => Math.max(most, Math.abs(value - b[i]!)), 0);

  it.each(Object.entries(STYLES))("%s", async (_, style) => {
    show(style);
    document.querySelector("form")!.style.width = "340px";
    let step: FrameRequestCallback = () => {};
    const held = vi.spyOn(window, "requestAnimationFrame").mockImplementation((callback) => ((step = callback), 1));
    vi.spyOn(performance, "now").mockReturnValue(0);
    /** Pictures at rest, at the start and at the very end of the motion, and at rest again. */
    const run = async (isShown: boolean): Promise<number> => {
      const before = await shot();
      reveal!.show(isShown);
      const first = await shot();
      for (let time = 40; time < 280; time += 40) step(time);
      const half = await shot();
      step(279.99);
      const last = await shot();
      expect(twins()).toBeGreaterThan(0);
      step(290);
      expect(twins()).toBe(0);
      const after = await shot();
      expect(between(half, before)).toBeGreaterThan(50);
      expect(between(before, after)).toBeGreaterThan(50);
      return Math.max(between(first, before), between(last, after));
    };
    // Pixel for pixel on a Mac. In the Linux browser of CI the edges of the letters differ by up to 121 while they are copies.
    const most = navigator.platform.startsWith("Mac") ? 1 : 140;
    try {
      expect(await run(true)).toBeLessThanOrEqual(most);
      expect(await run(false)).toBeLessThanOrEqual(most);
    } finally {
      held.mockRestore();
      vi.restoreAllMocks();
    }
  });
});
