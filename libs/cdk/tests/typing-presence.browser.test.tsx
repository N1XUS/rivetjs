// `@rivetjs/cdk/typing-presence` in Chromium: the bubble grows from the dots, the text stays one text, rows close the gap.
import { afterEach, describe, expect, it } from "vitest";
import { attachTypingPresence, type TypingPresenceController } from "../typing-presence/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
let host: HTMLElement | undefined;
let presence: TypingPresenceController | undefined;
afterEach(() => {
  presence?.destroy();
  host?.remove();
});

const CSS = `
ul { margin: 0; padding: 0; width: 300px; list-style: none; font: 15px/20px sans-serif }
li { margin-bottom: 8px }
[data-typing-presence] { position: relative; width: fit-content; max-width: 240px; padding: 9px 14px }
[data-typing-presence][data-typing] { width: 34px; height: 20px }
[data-typing-skin] { position: absolute; inset: 0; z-index: -1; border-radius: 19px; background: #ddd }
[data-typing] [data-typing-content] { display: none }
[data-typing-dots] { position: absolute; left: 16px; bottom: 15px; display: none }
[data-typing] [data-typing-dots], [data-landing] [data-typing-dots] { display: flex }
[data-typing-dots] i { width: 8px; height: 8px }`;

function mount({ isTyping = true, dir = "ltr", at = "top" } = {}) {
  host = document.createElement("div");
  host.dir = dir;
  host.style.cssText = at === "bottom" ? "position:fixed;bottom:0" : "";
  host.innerHTML = `<style>${CSS}</style><ul><li>Any luck with the house?</li>
<li id="row"><div data-typing-presence ${isTyping ? "data-typing" : ""}><div data-typing-skin></div><div data-typing-content></div><div data-typing-dots><i></i><i></i><i></i></div></div></li>
<li id="below">Below</li></ul>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-typing-presence]")!;
  const left: number[] = [];
  presence = attachTypingPresence(root, { onLeft: () => left.push(1) });
  return {
    root,
    left,
    row: host.querySelector<HTMLElement>("#row")!,
    below: host.querySelector<HTMLElement>("#below")!,
    content: root.querySelector<HTMLElement>("[data-typing-content]")!,
    skin: root.querySelector<HTMLElement>("[data-typing-skin]")!,
  };
}
const inset = (skin: HTMLElement) =>
  (/inset\(([^)]*?)( round|\))/.exec(getComputedStyle(skin).clipPath)?.[1] ?? "0px").split(" ").map((side) => Math.round(parseFloat(side)));
const LONG = "We found a place by the water. Four beds, one very loud frog.";

describe("typing presence", () => {
  it("keeps corners that differ while it grows", () => {
    const { content, skin } = mount();
    skin.style.borderRadius = "5px 19px 19px 5px";
    content.textContent = LONG;
    presence!.show(false);
    expect(getComputedStyle(skin).clipPath).toContain("round 5px 19px 19px 5px");
  });

  it("grows from the box of the dots into the message; the rows below do not jump", async () => {
    const { root, content, skin, below } = mount();
    const top = below.getBoundingClientRect().top;
    content.textContent = LONG;
    presence!.show(false);
    expect(root.hasAttribute("data-typing")).toBe(false);
    const [above, right, bottom, left] = inset(skin);
    expect([above, left]).toEqual([0, 0]);
    expect(right).toBeGreaterThan(120);
    expect(bottom).toBeGreaterThan(0);
    expect(Math.abs(below.getBoundingClientRect().top - top)).toBeLessThan(4);
    await sleep(900);
    expect(skin.style.clipPath).toBe("");
    expect(below.getBoundingClientRect().top).toBeGreaterThan(top + 15);
  });

  it("in a list that is held at its end it grows upwards, from the right on right to left pages", () => {
    const { content, skin } = mount({ at: "bottom", dir: "rtl" });
    content.textContent = LONG;
    presence!.show(false);
    const [above, right, bottom, left] = inset(skin);
    expect(above).toBeGreaterThan(0);
    expect(bottom! <= 0).toBe(true);
    expect(right).toBe(0);
    expect(left).toBeGreaterThan(120);
  });

  it("the message is one text all the time; the moving words are for the eyes only and go", async () => {
    const { content } = mount();
    content.textContent = LONG;
    presence!.show(false);
    expect(content.firstChild!.textContent).toBe(LONG);
    const stage = content.querySelector("[data-text-stage]")!;
    expect(stage.getAttribute("aria-hidden")).toBe("true");
    expect(stage.textContent).toBe(LONG);
    // The words break into the same lines.
    expect(stage.getBoundingClientRect().height).toBe(content.getBoundingClientRect().height);
    const lines = (node: Node) => {
      const range = document.createRange();
      range.selectNodeContents(node);
      return new Set([...range.getClientRects()].map((rect) => Math.round(rect.right))).size;
    };
    expect(lines(content.firstChild!)).toBeGreaterThan(1);
    await sleep(1000);
    expect(content.innerHTML).toBe(LONG);
    expect(content.getAttribute("style")).toBeNull();
  });

  it("stops without a message: the row leaves, the gap closes, then the app is told, once", async () => {
    const { row, below, left } = mount();
    presence!.show(false);
    presence!.show(false);
    await sleep(120);
    expect(left).toEqual([]);
    const top = below.getBoundingClientRect().top;
    await sleep(700);
    expect(left).toEqual([1]);
    expect(row.offsetHeight).toBe(0);
    expect(below.getBoundingClientRect().top).toBeLessThan(top - 20);
    // The same row again.
    presence!.show(true);
    expect(row.offsetHeight).toBeGreaterThan(0);
  });

  it("types again while the row leaves: it stays", async () => {
    const { root, row, left } = mount();
    presence!.show(false);
    await sleep(110);
    presence!.show(true);
    await sleep(400);
    expect(left).toEqual([]);
    expect(row.offsetHeight).toBeGreaterThan(0);
    expect(getComputedStyle(root).opacity).toBe("1");
  });

  it("the text may come a moment after the end of the typing", async () => {
    const { root, content, left } = mount();
    presence!.show(false);
    await sleep(20);
    content.textContent = "Bring the big pan!";
    await sleep(600);
    expect(left).toEqual([]);
    expect(root.hasAttribute("data-typing")).toBe(false);
  });

  it("a new row comes in and the others make room from where they were", async () => {
    const { root, row, below } = mount();
    row.remove();
    const top = below.getBoundingClientRect().top;
    below.before(row);
    presence!.show(true, true);
    expect(Math.abs(below.getBoundingClientRect().top - top)).toBeLessThan(4);
    expect(Number(getComputedStyle(root).opacity)).toBeLessThan(0.5);
    await sleep(700);
    expect(getComputedStyle(root).transform).toBe("none");
  });

  it("sent right after it came in: ends clean", async () => {
    const { root, content, skin } = mount();
    presence!.show(true, true);
    await sleep(50);
    content.innerHTML = "See <b>this</b>";
    presence!.show(false);
    await sleep(900);
    expect(root.hasAttribute("data-landing")).toBe(false);
    expect(skin.style.clipPath).toBe("");
    expect(content.innerHTML).toBe("See <b>this</b>");
    expect(getComputedStyle(root).opacity).toBe("1");
  });
});
