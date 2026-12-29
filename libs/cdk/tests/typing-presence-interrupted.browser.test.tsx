// `@rivetjs/cdk/typing-presence` in Chromium: what happens when the person or the app changes their mind halfway.
import { afterEach, describe, expect, it } from "vitest";
import { attachTypingPresence, type TypingPresenceController, type TypingPresenceOptions } from "../typing-presence/index.tsx";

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

function mount(options: TypingPresenceOptions = {}, dir = "ltr") {
  host = document.createElement("div");
  host.dir = dir;
  host.innerHTML = `<style>${CSS}</style><ul><li id="row"><div data-typing-presence data-typing><div data-typing-skin></div><div data-typing-content></div><div data-typing-dots><i></i><i></i><i></i></div></div></li>
<li id="below">Below</li></ul>`;
  document.body.append(host);
  const root = host.querySelector<HTMLElement>("[data-typing-presence]")!;
  const log: string[] = [];
  presence = attachTypingPresence(root, { onChange: (isTyping) => log.push(isTyping ? "dots" : "message"), onLeft: () => log.push("left"), ...options });
  return {
    root,
    log,
    row: host.querySelector<HTMLElement>("#row")!,
    content: root.querySelector<HTMLElement>("[data-typing-content]")!,
    skin: root.querySelector<HTMLElement>("[data-typing-skin]")!,
  };
}
const running = (root: HTMLElement) => root.getAnimations({ subtree: true }).filter((animation) => animation.playState === "running").length;

describe("typing presence, interrupted", () => {
  it("types again while the bubble still grows: small at once, nothing goes on moving, then it grows again", async () => {
    const { root, content, skin, log } = mount();
    content.textContent = "On my way, ten minutes";
    presence!.show(false);
    await sleep(60);
    expect(running(root)).toBeGreaterThan(3);
    presence!.show(true);
    expect(running(root)).toBe(0);
    expect([skin.style.clipPath, root.hasAttribute("data-landing"), content.querySelector("[data-text-stage]")]).toEqual(["", false, null]);
    expect(root.getBoundingClientRect().height).toBeLessThan(45);
    presence!.show(false);
    await sleep(900);
    expect(content.innerHTML).toBe("On my way, ten minutes");
    expect(log).toEqual(["message", "dots", "message"]);
  });

  it("destroyed while it grows or while the row leaves: all parts in their place, the app hears nothing more", async () => {
    const { root, content, skin, log, row } = mount();
    content.textContent = "On my way";
    presence!.show(false);
    await sleep(40);
    presence!.destroy();
    expect([running(root), skin.style.clipPath, content.innerHTML]).toEqual([0, "", "On my way"]);
    content.textContent = "";
    root.setAttribute("data-typing", "");
    presence = attachTypingPresence(root, { onLeft: () => log.push("left") });
    presence.show(false);
    await sleep(100);
    presence.destroy();
    await sleep(300);
    expect(log).toEqual(["message"]);
    expect(row.offsetHeight).toBeGreaterThan(0);
    expect(getComputedStyle(row).opacity).toBe("1");
  });

  it("a row that has left and types again comes in; without typing nothing happens", async () => {
    const { root, row, log } = mount();
    presence!.show(false);
    await sleep(600);
    expect(log).toEqual(["left"]);
    presence!.show(false);
    await sleep(120);
    expect(log).toEqual(["left"]);
    presence!.show(true);
    expect(row.style.display).toBe("");
    expect(Number(getComputedStyle(root).opacity)).toBeLessThan(0.5);
    await sleep(600);
    expect(getComputedStyle(root).transform).toBe("none");
    expect(log).toEqual(["left", "dots"]);
  });

  it("the picture beside it comes in with it, from the right on right to left pages", async () => {
    const picture = document.createElement("img");
    const { root } = mount({ avatar: () => picture }, "rtl");
    root.before(picture);
    presence!.show(true, true);
    expect(picture.getAnimations()).toHaveLength(1);
    expect(root.style.transformOrigin).toBe("100% 100%");
    expect(new DOMMatrix(getComputedStyle(root).transform).e).toBeGreaterThan(0);
  });
});
