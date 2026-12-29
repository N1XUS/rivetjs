// The copy of a number that rolls stands exactly where the text is, whatever styles an app gives it: font, size, spacing, padding,
// borders, alignment, direction, zoom. Compared by the letters, not by the boxes.
import { afterEach, describe, expect, it } from "vitest";
import { dropPicture, pictureOf, rollOver } from "../number/picture.ts";

const STYLES: Record<string, { own?: string; around?: string; dir?: string }> = {
  default: {},
  Georgia: { own: "font-family:Georgia,serif" },
  "mono 13": { own: "font:13px Menlo,'DejaVu Sans Mono',monospace" },
  "24 bold": { own: "font-size:24px;font-weight:700" },
  "light italic": { own: "font:italic 300 19px Palatino,serif" },
  "letter-spacing": { own: "letter-spacing:.2em" },
  tight: { own: "letter-spacing:-.04em" },
  "padding and border": { own: "padding:7px 30px 2px 11px;border:5px solid" },
  "tall line": { own: "line-height:3" },
  "block, end": { own: "display:block;text-align:end" },
  "block, centre, indent": { own: "display:block;text-align:center;text-indent:22px" },
  "centred in a high box": { own: "display:flex;height:70px;align-items:center;justify-content:center" },
  "no equal digits": { own: "font-family:Gill Sans,Avenir Next,sans-serif;font-variant-numeric:proportional-nums" },
  rtl: { dir: "rtl" },
  "zoom 1.25": { around: "zoom:1.25" },
  "scaled 1.13": { around: "transform:scale(1.13);transform-origin:0 0" },
  "half a pixel": { around: "padding:3.37px 0 0 2.41px" },
};

const lettersOf = (element: Element): DOMRect => {
  const range = document.createRange();
  range.selectNodeContents(element.firstChild!);
  return range.getBoundingClientRect();
};

function show(name: string, text: string): HTMLElement {
  const { own = "", around = "", dir = "" } = STYLES[name]!;
  document.body.innerHTML = `<div dir="${dir}" style="position:relative;width:400px;font:16px sans-serif;${around}"><output style="font-kerning:none;font-variant-numeric:tabular-nums;${own}">${text}</output></div>`;
  return document.querySelector("output")!;
}

afterEach(() => {
  const output = document.querySelector("output");
  if (output) dropPicture(output);
  document.body.innerHTML = "";
});

describe("the copy of a rolling number", () => {
  it.each(Object.keys(STYLES))("stands on the text: %s", (name) => {
    const output = show(name, "1,391");
    rollOver(output, [{ text: "1,391", from: "1,284", value: 1391, previousValue: 1284 }]);
    const copy = pictureOf(output);
    expect(copy, "it rolls").toBeDefined();
    const [real, own] = [lettersOf(output), lettersOf(copy!.firstElementChild!)];
    expect(Math.abs(own.left - real.left), "left").toBeLessThan(0.3);
    expect(Math.abs(own.top - real.top), "top").toBeLessThan(0.3);
    expect(Math.abs(own.width - real.width), "width").toBeLessThan(0.3);
    expect(getComputedStyle(copy!).fontSize).toBe(getComputedStyle(output).fontSize);
  });

  it("changes at once where single digits would stand in another order, or on other lines", () => {
    const output = show("rtl", "5 $");
    rollOver(output, [{ text: "5 $", from: "4 $", value: 5, previousValue: 4 }]);
    expect(pictureOf(output)).toBeUndefined();
    output.style.cssText = "display:block;width:20px";
    output.textContent = "1 000 000";
    output.parentElement!.dir = "ltr";
    rollOver(output, [{ text: "1 000 000", from: "1 000 001", value: 1e6, previousValue: 1e6 + 1 }]);
    expect(pictureOf(output)).toBeUndefined();
  });

  it("leaves none of its styles behind", () => {
    const output = show("default", "7");
    output.style.setProperty("text-shadow", "1px 1px red");
    const before = output.getAttribute("style");
    rollOver(output, [{ text: "7", from: "6", value: 7, previousValue: 6 }]);
    expect(output.style.textShadow).toBe("none");
    dropPicture(output);
    expect(output.style.textShadow).toContain("red");
    expect(output.style.length).toBe(Object.assign(document.createElement("i"), { style: before }).style.length);
  });
});
