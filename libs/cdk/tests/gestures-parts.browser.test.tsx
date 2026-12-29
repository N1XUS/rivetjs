// Content of an app inside a component with gestures: whose part it is, whose press, whose keys, and copies that repeat no id.
import { afterEach, describe, expect, it } from "vitest";

import { createScrubber } from "../audio-player/scrub.ts";
import { attachScrubChart } from "../scrub-chart/index.tsx";
import { cloneWithoutIds, controlIn, ownPart, ownParts, usesArrows } from "../gestures/index.tsx";
import { attachUndoBar } from "../undo-bar/index.tsx";

let host: HTMLElement | undefined;
const page = (html: string): HTMLElement => {
  host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  return host;
};
afterEach(() => host?.remove());

describe("ownPart", () => {
  const box = (id: string, before = "") => `<div data-box id="${id}">${before}<i data-part id="${id}-part"></i></div>`;

  it("skips the parts of one inside, also when it stands first", () => {
    const outer = page(box("outer", `<div>${box("inner")}</div>`)).querySelector("#outer")!;
    expect(outer.querySelector("[data-part]")!.id).toBe("inner-part");
    expect(ownPart(outer, "[data-box]", "[data-part]")!.id).toBe("outer-part");
    expect(ownParts(outer, "[data-box]", "[data-part]")).toHaveLength(1);
    expect(ownPart(outer.querySelector("#inner")!, "[data-box]", "[data-part]")!.id).toBe("inner-part");
  });

  it("finds parts of a root without its own attribute, inside of another one", () => {
    const around = page(`<div data-box><div id="plain"><i data-part></i></div></div>`);
    expect(ownPart(around.querySelector("#plain")!, "[data-box]", "[data-part]")).not.toBeNull();
    expect(ownPart(around.querySelector("#plain")!, "[data-box]", "[data-none]")).toBeNull();
  });
});

describe("controlIn", () => {
  it("knows every kind of control, not the area itself and nothing around it", () => {
    const root = page(`<label><div id="area" role="slider">
      <a href="#"><b class="yes"></b></a><button><b class="yes"></b></button><label class="yes"></label><summary class="yes"></summary>
      <div role="switch"><b class="yes"></b></div><div role="slider" class="yes"></div><div contenteditable class="yes"></div><div data-no-drag class="yes"></div>
      <p class="no"></p><div role="group" class="no"></div><div contenteditable="false" class="no"></div>
    </div></label>`).querySelector("#area")!;
    expect(root.querySelectorAll(".yes")).toHaveLength(8);
    for (const element of root.querySelectorAll(".yes")) expect(controlIn(element, root), element.outerHTML).not.toBeNull();
    for (const element of root.querySelectorAll(".no")) expect(controlIn(element, root), element.outerHTML).toBeNull();
    expect(controlIn(root, root)).toBeNull();
    expect(controlIn(document, root)).toBeNull();
  });

  it("usesArrows: fields, sliders and lists, not a button", () => {
    const root =
      page(`<input class="yes"><input type="range" class="yes"><textarea class="yes"></textarea><select class="yes"></select><i role="tab" class="yes"></i>
      <button class="no"></button><input type="checkbox" class="no"><a href="#" class="no"></a><p class="no"></p>`);
    for (const element of root.querySelectorAll(".yes")) expect(usesArrows(element), element.outerHTML).toBe(true);
    for (const element of root.querySelectorAll(".no")) expect(usesArrows(element), element.outerHTML).toBe(false);
    expect(usesArrows(window)).toBe(false);
  });
});

describe("cloneWithoutIds", () => {
  it("repeats no id, and a drawing keeps its own gradient after the original has gone", () => {
    const root = page(`<div id="card"><p id="name">Mia</p>
      <svg width="20" height="20"><defs><linearGradient id="glow"><stop stop-color="red"/></linearGradient></defs><rect fill="url(#glow)" width="20" height="20"/><use href="#glow"/><path fill="url(#elsewhere)"/></svg></div>`);
    const copy = cloneWithoutIds(root.querySelector("#card")!);
    root.append(copy);
    const ids = [...root.querySelectorAll("[id]")].map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
    const id = copy.querySelector("linearGradient")!.id;
    expect(id).not.toBe("");
    expect(copy.querySelector("rect")!.getAttribute("fill")).toBe(`url(#${id})`);
    expect(copy.querySelector("use")!.getAttribute("href")).toBe(`#${id}`);
    expect(copy.querySelector("path")!.getAttribute("fill")).toBe("url(#elsewhere)");
    expect(root.querySelector("rect")!.getAttribute("fill")).toBe("url(#glow)");
    expect(copy.querySelector("p")!.hasAttribute("id")).toBe(false);
  });
});

describe("in the components", () => {
  it("a bar with an undo in the row of another one: the outer one folds with its own parts", async () => {
    const bar = (id: string, content: string) =>
      `<div data-undo-bar id="${id}" style="position:relative;height:60px"><div data-undo-skin></div><div data-undo-content>${content}</div>
       <div data-undo-pill id="${id}-pill" style="width:120px;height:40px"><button data-undo-button>Undo</button></div><p data-undo-status role="status"></p></div>`;
    const root = page(bar("outer", bar("inner", "Row")));
    const outer = attachUndoBar(root.querySelector("#outer")!, { duration: 5000 });
    outer.remove();
    await new Promise((resolve) => setTimeout(resolve, 60));
    expect(root.querySelector("#outer-pill")!.getAnimations({ subtree: true }).length).toBeGreaterThan(0);
    expect(root.querySelector("#inner-pill")!.getAnimations({ subtree: true })).toHaveLength(0);
    outer.destroy();
  });

  it("a slider of the app before the chart keeps its value and its words", () => {
    const root =
      page(`<div data-scrub-chart><input type="range" id="app" min="0" max="10" value="7" aria-valuetext="seven"><div data-scrub-plot style="width:200px;height:80px">
      <svg data-scrub-line></svg><div data-scrub-range><div><div></div></div></div><div data-scrub-mark="from"><i data-scrub-dot></i></div><div data-scrub-mark="to"><i data-scrub-dot></i></div>
      <input data-scrub-input type="range" min="0" max="2" value="2"></div></div>`).querySelector<HTMLElement>("[data-scrub-chart]")!;
    const app = root.querySelector<HTMLInputElement>("#app")!;
    const ours = root.querySelector<HTMLInputElement>("[data-scrub-input]")!;
    const chart = attachScrubChart(root, {
      points: [
        { x: 0, y: 10 },
        { x: 100, y: 20 },
        { x: 200, y: 30 },
      ],
      valueText: ({ index }) => `point ${index}`,
    });
    ours.value = "1";
    chart.input();
    expect(ours.getAttribute("aria-valuetext")).toBe("point 1");
    expect([app.value, app.getAttribute("aria-valuetext"), app.max]).toEqual(["7", "seven", "10"]);
    chart.destroy();
  });

  it("a marker on the track of a recording takes its own press", () => {
    const root = page(`<div id="track" style="width:200px;height:40px"><button>Chapter</button><input type="range"></div>`);
    const track = root.querySelector<HTMLElement>("#track")!;
    const times: number[] = [];
    const scrubber = createScrubber({ duration: () => 100, position: () => 0, onScrub: (time) => times.push(time), onCommit: () => {} });
    track.addEventListener("pointerdown", (event) => scrubber.onPointerDown(event));
    track.addEventListener("mousedown", (event) => scrubber.onMouseDown(event));
    const press = (target: Element) => {
      target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, pointerId: 1, isPrimary: true, clientX: 60 }));
      return target.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true, button: 0 }));
    };
    expect(press(track.querySelector("button")!)).toBe(true);
    expect(times).toEqual([]);
    expect(press(track)).toBe(false);
    expect(times).toHaveLength(1);
  });
});
