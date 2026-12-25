// The motion of a progress bar, a ring and a meter: the fill and the number on one clock, taken over in flight, on from the running
// piece, and what the page itself holds is final from the first moment.
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, render } from "@rivetjs/runtime/testing";
import { Meter } from "../meter/index.tsx";
import { ProgressBar, progressMotion, type ProgressBarProps } from "../progress-bar/index.tsx";

afterEach(() => {
  cleanup();
  document.documentElement.dir = "";
  scrollTo(0, 0);
});

const BAR = progressMotion({ fill: ".fill", output: ".number" });
const RING = progressMotion({ kind: "ring", fill: ".arc", output: ".number" });
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

const CSS = `
  .track { position: relative; overflow: hidden; width: 300px; height: 8px }
  .fill { position: absolute; inset: 0; background: rgb(1, 2, 3); translate: calc((var(--value, 0) - 100) * 1% * var(--way, 1)) }
  [dir=rtl] .fill { --way: -1 }
  [role]:not([aria-valuenow]) .fill { width: 40%; translate: none; animation: run 1s linear infinite }
  .fill[data-settling] { background-clip: text; overflow: hidden }
  .fill[data-settling]::before { content: ""; position: absolute; inset: 0; background: var(--progress-paint) }
  @keyframes run { from { transform: translateX(100%) } to { transform: translateX(150%) } }`;

let sheet: HTMLStyleElement;
beforeAll(() => {
  sheet = document.createElement("style");
  sheet.textContent = CSS;
  document.head.append(sheet);
});
afterAll(() => sheet.remove());

function bar(props: Partial<ProgressBarProps> = {}, words?: string) {
  const value = signal(20);
  const isUnknown = signal(false);
  const { container } = render(() => (
    <div>
      <ProgressBar aria-label="Upload" motion={BAR} value={value()} isIndeterminate={isUnknown()} {...props}>
        {({ percentage, valueText }) => (
          <>
            <span class="number">{words ?? valueText()}</span>
            <div class="track">
              <div class="fill" style={{ "--value": percentage() }} />
            </div>
          </>
        )}
      </ProgressBar>
    </div>
  ));
  const root = container.querySelector<HTMLElement>("[role=progressbar]")!;
  const fill = root.querySelector<HTMLElement>(".fill")!;
  const track = root.querySelector<HTMLElement>(".track")!;
  return {
    value,
    isUnknown,
    root,
    fill,
    number: root.querySelector<HTMLElement>(".number")!,
    /** End of what is filled, in percent of the track. */
    end: () => ((fill.getBoundingClientRect().right - track.getBoundingClientRect().left) / 300) * 100,
  };
}

describe("a bar that moves", () => {
  it("does nothing before the first change", async () => {
    const { root, fill, number, end } = bar();
    await frame();
    expect(number.textContent).toBe("20%");
    expect(end()).toBeCloseTo(20, 0);
    expect(fill.getAnimations()).toHaveLength(0);
    expect(root.hasAttribute("data-moving")).toBe(false);
  });

  it("has the value at once, and the number is always where the bar is", async () => {
    const { value, root, number, end, fill } = bar();
    value.set(80);
    await frame();
    expect(root.getAttribute("aria-valuenow")).toBe("80");
    expect(root.getAttribute("aria-valuetext")).toBe("80%");
    expect(root.hasAttribute("data-moving")).toBe(true);
    const seen: number[] = [];
    for (let i = 0; i < 12; i++) {
      await frame();
      await frame();
      const said = parseInt(number.textContent!, 10);
      seen.push(said);
      expect(Math.abs(said - end())).toBeLessThan(8);
    }
    expect(new Set(seen).size).toBeGreaterThan(5);
    await wait(1300);
    expect(number.textContent).toBe("80%");
    expect(end()).toBeCloseTo(80, 0);
    // Nothing is left behind.
    expect(fill.style.translate).toBe("");
    expect(root.hasAttribute("data-moving")).toBe(false);
    expect(fill.getAnimations()).toHaveLength(0);
  });

  it("says 100 % only when the bar is there", async () => {
    const { value, root, number, end } = bar();
    value.set(100);
    await wait(120);
    expect(root.hasAttribute("data-moving")).toBe(true);
    expect(number.textContent).not.toBe("100%");
    while (root.hasAttribute("data-moving")) await frame();
    expect(end()).toBeGreaterThan(98.5);
    expect(number.textContent).toBe("100%");
  });

  it("takes over a lump in flight without a jump or a queue", async () => {
    const { value, number, end, fill } = bar();
    value.set(60);
    await wait(150);
    const before = end();
    value.set(90);
    await frame();
    expect(Math.abs(end() - before)).toBeLessThan(12);
    for (let i = 0; i < 30; i++) {
      value.set(60 + i);
      await frame();
      expect(fill.getAnimations().length).toBeLessThan(2);
    }
    await wait(1300);
    expect(number.textContent).toBe("89%");
    expect(end()).toBeCloseTo(89, 0);
  });

  it("grows from the start when the value gets known, out of the piece that ran", async () => {
    const { value, isUnknown, root, fill, number, end } = bar();
    isUnknown.set(true);
    await wait(50);
    const from = end();
    expect(from).toBeGreaterThan(70);
    value.set(30);
    isUnknown.set(false);
    await frame();
    expect(fill.hasAttribute("data-settling")).toBe(true);
    // There was no number: it has nothing to count down from.
    expect(number.textContent).toBe("30%");
    expect(getComputedStyle(fill, "::before").backgroundColor).toBe("rgb(1, 2, 3)");
    expect(end()).toBeGreaterThan(40);
    await wait(700);
    expect(fill.hasAttribute("data-settling")).toBe(false);
    expect(getComputedStyle(fill).backgroundColor).toBe("rgb(1, 2, 3)");
    await wait(700);
    expect(end()).toBeCloseTo(30, 0);
    expect(root.getAttribute("aria-valuenow")).toBe("30");
  });

  it("leaves words of the app and a value label alone", async () => {
    const own = bar({}, "Nearly there");
    own.value.set(70);
    await wait(100);
    expect(own.number.textContent).toBe("Nearly there");
    cleanup();
    const label = signal("1 of 4");
    const named = bar({ valueLabel: label });
    named.value.set(50);
    label.set("2 of 4");
    await wait(100);
    expect(named.number.textContent).toBe("2 of 4");
  });

  it("changes at once where nobody can see it", async () => {
    const { value, root, number, fill } = bar({ style: { marginTop: "5000px" } });
    value.set(70);
    await frame();
    expect(number.textContent).toBe("70%");
    expect(fill.getAnimations()).toHaveLength(0);
    expect(root.hasAttribute("data-moving")).toBe(false);
  });

  it("runs from the right in a page that does", async () => {
    document.documentElement.dir = "rtl";
    const { value, fill } = bar();
    value.set(100);
    await wait(100);
    const track = fill.parentElement!.getBoundingClientRect();
    expect(fill.getBoundingClientRect().left).toBeGreaterThan(track.left);
    expect(fill.getBoundingClientRect().right).toBeGreaterThan(track.right);
    await wait(1200);
    expect(fill.getBoundingClientRect().left).toBeCloseTo(track.left, 0);
  });
});

describe("a ring and a meter", () => {
  it("draw their arc and count their number", async () => {
    const value = signal(20);
    const { container } = render(() => (
      <ProgressBar aria-label="Upload" motion={RING} value={value()}>
        {({ percentage, valueText }) => (
          <>
            <svg viewBox="0 0 36 36" width="36" height="36">
              <circle class="arc" cx="18" cy="18" r="16" fill="none" stroke="red" stroke-dasharray="100" stroke-dashoffset={100 - percentage()!} />
            </svg>
            <span class="number">{valueText()}</span>
          </>
        )}
      </ProgressBar>
    ));
    const arc = container.querySelector<SVGElement>(".arc")!;
    value.set(80);
    await wait(150);
    const at = parseFloat(getComputedStyle(arc).strokeDashoffset);
    expect(at).toBeLessThan(79);
    expect(at).toBeGreaterThan(21);
    await wait(1300);
    expect(parseFloat(getComputedStyle(arc).strokeDashoffset)).toBeCloseTo(20, 0);
    expect(arc.style.strokeDashoffset).toBe("");
    expect(container.querySelector(".number")!.textContent).toBe("80%");
  });

  it("no more decimals on the way than at the end", async () => {
    const value = signal(61);
    const { container } = render(() => (
      <Meter aria-label="Storage" motion={BAR} value={value()} formatOptions={{ style: "unit", unit: "gigabyte" }}>
        {({ percentage, valueText }) => (
          <>
            <span class="number">{valueText()}</span>
            <div class="track">
              <div class="fill" style={{ "--value": percentage() }} />
            </div>
          </>
        )}
      </Meter>
    ));
    value.set(90);
    for (let i = 0; i < 10; i++) {
      await frame();
      expect(container.querySelector(".number")!.textContent).toMatch(/^\d+ GB$/);
    }
  });
});
