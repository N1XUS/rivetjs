// `@rivetjs/cdk/row-mark`: one mark under the pointer for every list of rows.
import { afterEach, describe, expect, it } from "vitest";
import { attachRowMark, type RowMarkController, type RowMarkOptions } from "../row-mark/index.ts";

const CSS = `* { box-sizing: border-box } .list { position: absolute; left: 30px; top: 20px; width: 240px; padding: 6px; border: 3px solid; isolation: isolate }
.row { padding: 8px 12px; border-radius: 9px; margin-block: 2px } .line { height: 9px }
.list::before { content: ""; position: absolute; z-index: -1; opacity: 0; background: silver; top: var(--rv-row-mark-top); left: var(--rv-row-mark-left);
width: var(--rv-row-mark-width); height: var(--rv-row-mark-height); border-radius: var(--rv-row-mark-radius) } .list[data-row-mark="on"]::before { opacity: 1 }`;
const ROWS = `<div class="row" role="menuitem">Rename</div><div class="row" role="menuitem">Copy</div><div class="row" role="menuitem">Move to</div>
<div class="line" role="separator"></div><div class="row" role="menuitem">Delete</div>`;

let mark: RowMarkController | undefined;
const start = (css = "", html = ROWS, options?: RowMarkOptions): HTMLElement => {
  document.body.innerHTML = `<style>${CSS}${css}</style><div class="list">${html}</div>`;
  const list = document.querySelector<HTMLElement>(".list")!;
  mark = attachRowMark(list, options);
  return list;
};
afterEach(() => {
  mark?.destroy();
  mark = undefined;
  document.body.replaceChildren();
});

const frame = () => new Promise<void>((resolve) => requestAnimationFrame(() => setTimeout(resolve)));
const rowsOf = (list: HTMLElement) => [...list.querySelectorAll<HTMLElement>(".row")];
/** Everything a mouse says when it gets to a point of the window. */
const moveTo = (x: number, y: number, type = "pointermove") => {
  const target = document.elementFromPoint(x, y)!;
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: "mouse", clientX: x, clientY: y }));
};
const middle = (row: HTMLElement): [number, number] => {
  const { left, top, width, height } = row.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};
const glideOf = (list: HTMLElement) =>
  list.getAnimations({ subtree: true }).find((one) => !(one instanceof CSSTransition) && (one.effect as KeyframeEffect).pseudoElement === "::before");
/** The mark as it is seen, in pixels of the window. */
const seen = (list: HTMLElement) => {
  const style = getComputedStyle(list, "::before");
  const edge = list.getBoundingClientRect();
  const scale = edge.width / list.offsetWidth;
  const at = (name: string) => parseFloat(style.getPropertyValue(name));
  const top = edge.top + (list.clientTop - list.scrollTop + at("top") + new DOMMatrixReadOnly(style.transform).f) * scale;
  const left = edge.left + (list.clientLeft - list.scrollLeft + at("left")) * scale;
  const [width, height] = [at("width") * scale, at("height") * scale];
  return { left, top, right: left + width, bottom: top + height, width, height, isOn: list.dataset.rowMark === "on", radius: style.borderTopLeftRadius };
};
const covered = (list: HTMLElement, row: HTMLElement) => {
  const [a, b] = [seen(list), row.getBoundingClientRect()];
  return (Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / b.height;
};
const isUnder = (list: HTMLElement, row: HTMLElement) => {
  const [a, b] = [seen(list), row.getBoundingClientRect()];
  expect(a.isOn).toBe(true);
  for (const side of ["left", "top", "right", "bottom"] as const) expect(Math.abs(a[side] - b[side]), side).toBeLessThan(0.6);
  expect(a.radius).toBe(getComputedStyle(row).borderTopLeftRadius);
};

describe.each(
  Object.entries({
    plain: "",
    "high rows, another font": ".row { font: 19px Georgia, serif; min-height: 56px; border-radius: 4px }",
    "rows of different heights": ".row:nth-child(2) { padding-block: 30px } .row:nth-child(3) { padding-block: 1px }",
    "to the left": ":root { direction: rtl } .row { margin-inline-start: 24px }",
    scrolled: ".list { height: 90px; overflow: auto }",
    zoomed: ":root { zoom: 1.25 }",
    "parts of a pixel": ".row { padding-block: 7.3px; margin-inline: 3.4px 1.7px }",
  }),
)("%s", (_name, css) => {
  it("is on the way at once, has the height of the row at every step, and lies exactly under it at rest", async () => {
    const list = start(css);
    for (const row of [...rowsOf(list), ...rowsOf(list).reverse()]) {
      row.scrollIntoView({ block: "nearest" });
      const isFirst = list.dataset.rowMark !== "on";
      moveTo(...middle(row));
      const glide = glideOf(list);
      if (!isFirst && row !== rowsOf(list).at(-1)) expect(glide).toBeTruthy();
      for (const at of glide ? [16, 33, 50, 90, 119] : []) {
        glide!.pause();
        glide!.currentTime = at;
        expect(Math.abs(seen(list).height - row.getBoundingClientRect().height)).toBeLessThan(0.6);
        expect(covered(list, row)).toBeGreaterThan(0.5);
      }
      glide?.finish();
      isUnder(list, row);
    }
  });
});

describe("the mark", () => {
  it("starts with its first picture on the move, one row away at most, and from where it is when it turns round", () => {
    const list = start();
    const [first, second, , last] = rowsOf(list);
    moveTo(...middle(first!));
    expect(glideOf(list)).toBeUndefined();
    moveTo(...middle(last!));
    const glide = glideOf(list)!;
    expect(glide.currentTime).toBe(16);
    glide.pause();
    glide.currentTime = 0;
    expect(last!.getBoundingClientRect().top - seen(list).top).toBeCloseTo(last!.offsetHeight, 0);
    glide.finish();
    moveTo(...middle(last!));
    moveTo(...middle(second!));
    glideOf(list)!.finish();
    moveTo(...middle(first!));
    const half = glideOf(list)!;
    half.currentTime = 40;
    const { top } = seen(list);
    moveTo(...middle(second!));
    glideOf(list)!.currentTime = 0;
    expect(seen(list).top).toBeCloseTo(top, 0);
  });

  it("stays between the rows, and goes with the pointer or over a disabled row", () => {
    const list = start("", ROWS + `<div class="row" role="menuitem" aria-disabled="true">Print</div>`);
    const rows = rowsOf(list);
    moveTo(...middle(rows[2]!));
    moveTo(...middle(list.querySelector<HTMLElement>(".line")!));
    isUnder(list, rows[2]!);
    const { left, bottom } = rows[2]!.getBoundingClientRect();
    moveTo(left + 20, bottom + 1);
    isUnder(list, rows[2]!);
    moveTo(...middle(rows[3]!));
    glideOf(list)!.finish();
    isUnder(list, rows[3]!);
    moveTo(...middle(rows[4]!));
    expect(list.dataset.rowMark).toBe("");
    moveTo(...middle(rows[3]!));
    list.dispatchEvent(new PointerEvent("pointerleave"));
    expect(list.dataset.rowMark).toBe("");
  });

  it("stays on a row with an open submenu, not on an open row of a tree", () => {
    const list = start("", ROWS);
    const [row] = rowsOf(list);
    row!.setAttribute("aria-expanded", "true");
    moveTo(...middle(row!));
    list.dispatchEvent(new PointerEvent("pointerleave"));
    expect(list.dataset.rowMark).toBe("");
    row!.setAttribute("aria-haspopup", "menu");
    moveTo(...middle(row!));
    list.dispatchEvent(new PointerEvent("pointerleave"));
    expect(list.dataset.rowMark).toBe("on");
  });

  it("knows other rows by a selector", () => {
    const html = `<div class="row" role="row">src</div><div class="row" role="row">docs</div>`;
    const list = start("", html);
    moveTo(...middle(rowsOf(list)[1]!));
    expect(list.dataset.rowMark).toBe("");
    mark!.destroy();
    mark = attachRowMark(list, { rows: '[role="row"]' });
    moveTo(...middle(rowsOf(list)[1]!));
    isUnder(list, rowsOf(list)[1]!);
  });

  it("stays when the list changes behind its row, else it waits for the pointer", async () => {
    const list = start();
    const rows = rowsOf(list);
    const at = middle(rows[1]!);
    moveTo(...at);
    rows[3]!.remove();
    await frame();
    isUnder(list, rows[1]!);
    rows[0]!.remove();
    await frame();
    expect(list.dataset.rowMark).toBe("");
    // The browser says which row is under the pointer now; the pointer has not moved.
    moveTo(...at, "pointerover");
    expect(list.dataset.rowMark).toBe("");
    moveTo(at[0] + 1, at[1]);
    isUnder(list, document.elementFromPoint(...at) as HTMLElement);
  });

  it("goes when its own row goes, and keeps its place under a row that is still on its way there", async () => {
    const list = start();
    const [first, second] = rowsOf(list);
    moveTo(...middle(second!));
    second!.animate([{ transform: "translateY(-30px)" }, { transform: "none" }], 60_000);
    mark!.check();
    expect(list.dataset.rowMark).toBe("on");
    expect(parseFloat(list.style.getPropertyValue("--rv-row-mark-top"))).toBeCloseTo(second!.offsetTop, 0);
    second!.remove();
    await frame();
    expect(list.dataset.rowMark).toBe("");
    expect(first!.isConnected).toBe(true);
  });

  it("goes with a key, also one pressed in a field beside the list, and leaves nothing behind", () => {
    const list = start();
    document.body.insertAdjacentHTML("beforeend", "<input>");
    const input = document.querySelector("input")!;
    const [row] = rowsOf(list);
    const press = (target: Element, key: string) => target.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    moveTo(...middle(row!));
    press(input, "a");
    expect(list.dataset.rowMark).toBe("on");
    press(input, "ArrowDown");
    expect(list.dataset.rowMark).toBe("");
    const [x, y] = middle(row!);
    moveTo(x + 1, y);
    expect(list.dataset.rowMark).toBe("on");
    press(row!, "a");
    expect(list.dataset.rowMark).toBe("");
    mark!.destroy();
    mark = undefined;
    expect(list.getAttribute("style")).toBeFalsy();
    expect(list.hasAttribute("data-row-mark")).toBe(false);
  });

  it("does not answer to a finger", () => {
    const list = start();
    rowsOf(list)[0]!.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "touch", clientX: 5, clientY: 5 }));
    expect(list.dataset.rowMark).toBe("");
  });
});
