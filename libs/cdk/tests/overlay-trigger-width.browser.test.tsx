import { afterEach, expect, it } from "vitest";
import { overlayPosition } from "../overlay/position.ts";

const made: { remove(): void }[] = [];

/** Puts a plain box on the page and takes it away after the test. */
function box(css: string): HTMLElement {
  const element = document.createElement("div");
  element.style.cssText = css;
  document.body.append(element);
  made.push(element);
  return element;
}

afterEach(() => {
  for (const one of made.splice(0)) one.remove();
});

it("places a popup as wide as its trigger right at the first try", () => {
  const room = document.documentElement.clientWidth;
  const target = box(`position:absolute;top:40px;left:40px;width:${room - 80}px;height:36px`);
  const overlay = box("position:absolute;min-width:var(--trigger-width);height:80px");
  const position = overlayPosition({ target, overlay, placement: "bottom", isOpen: true } as never);
  made.push({ remove: () => position.dispose?.() });
  expect(Math.round(overlay.getBoundingClientRect().left)).toBe(40);
  expect(document.documentElement.scrollWidth).toBe(room);
});
