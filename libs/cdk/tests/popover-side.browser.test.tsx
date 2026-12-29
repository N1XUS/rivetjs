// The side of an open panel (`overlayPosition`): chosen when it opens, kept while its content grows and shrinks, chosen anew with the window.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { Dialog, DialogTrigger } from "../dialog/index.tsx";
import { attachPanelMotion } from "../panel-motion/index.ts";
import { Popover, type PopoverProps } from "../popover/index.tsx";
import { PortalProvider } from "../portal/index.tsx";
import { Tooltip, TooltipTrigger } from "../tooltip/index.tsx";

const frame = () => new Promise(requestAnimationFrame);
const settle = async () => {
  for (let i = 0; i < 4; i++) {
    await flush();
    await frame();
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
const press = (element: Element) => {
  const at = { bubbles: true, cancelable: true, composed: true, pointerType: "mouse", button: 0, detail: 1 };
  element.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
  element.dispatchEvent(new PointerEvent("pointerup", at));
  element.dispatchEvent(new MouseEvent("click", at));
};

beforeEach(() => page.viewport(390, 760));
afterEach(async () => {
  document.documentElement.dir = "";
  cleanup();
  await flush();
  document.body.replaceChildren();
});

/** A panel whose content is `size` high (or wide) and grows without a frame of its own (no motion, no padding). */
async function open(
  at: Partial<CSSStyleDeclaration>,
  props: Partial<PopoverProps>,
  size: number,
  axis: "height" | "width" = "height",
  container: HTMLElement = document.body,
) {
  const style = { position: "fixed", ...at } as never;
  render(() => (
    <PortalProvider container={container}>
      <div style={style}>
        <DialogTrigger>
          <Button style={{ width: "100px", height: "40px", padding: "0", border: "0" }}>Open</Button>
          <Popover {...props} style={{ overflow: "auto", background: "white" }}>
            <Dialog aria-label="Panel" style={{ outline: "none" }}>
              <div id="content" style={{ width: "120px", height: "100px", [axis]: `${size}px` }} />
            </Dialog>
          </Popover>
        </DialogTrigger>
      </div>
    </PortalProvider>
  ));
  press($(".rv-Button"));
  await settle();
}
const grow = async (size: number, axis: "height" | "width" = "height") => {
  $("#content").style[axis] = `${size}px`;
  await settle();
};
const panel = () => $(".rv-Popover");
const side = () => panel().dataset.placement;
const box = (element: Element = panel()) => element.getBoundingClientRect();
const field = () => box($(".rv-Button"));

describe("an open panel", () => {
  // Room for 330 px on its side, for 350 on the other one.
  it.each([
    ["bottom", "ltr", { left: "40px", top: "370px" }],
    ["bottom", "rtl", { right: "40px", top: "370px" }],
    ["top", "ltr", { left: "40px", top: "350px" }],
    ["top", "rtl", { right: "40px", top: "350px" }],
  ] as const)("stays %s of its field when it grows past the window (%s)", async (from, dir, at) => {
    document.documentElement.dir = dir;
    await open(at, { placement: `${from} start` }, 320);
    expect(side()).toBe(from);
    const edge = () => (from === "bottom" ? box().top - field().bottom : field().top - box().bottom);
    const gap = edge();
    for (const size of [340, 600, 320, 420]) {
      await grow(size);
      expect(side(), `${size}`).toBe(from);
      expect(edge(), `${size}`).toBeCloseTo(gap, 0);
      expect(box().top).toBeGreaterThanOrEqual(12);
      expect(box().bottom).toBeLessThanOrEqual(760 - 12);
      // What has no room scrolls.
      expect(panel().scrollHeight - panel().clientHeight).toBeCloseTo(Math.max(0, size - box().height), 0);
    }
  });

  it.each([
    ["right", "ltr", { left: "150px", top: "100px" }],
    ["left", "rtl", { left: "140px", top: "100px" }],
  ] as const)("stays %s of its field when it gets wider (%s)", async (from, dir, at) => {
    document.documentElement.dir = dir;
    await open(at, { placement: "end" }, 110, "width");
    expect(side()).toBe(from);
    await grow(135, "width");
    expect(side()).toBe(from);
  });

  it("is on the side with room when it opens, and keeps that one when it gets smaller", async () => {
    await open({ left: "40px", top: "500px" }, { placement: "bottom" }, 300);
    expect(side()).toBe("top");
    await grow(60);
    expect(side()).toBe("top");
  });

  it("measures once more before the first picture", async () => {
    const watch = new MutationObserver(() => {
      if (!document.querySelector("#content")) return;
      watch.disconnect();
      // As a list does that fills itself when it is in the page.
      queueMicrotask(() => ($("#content").style.height = "300px"));
    });
    watch.observe(document.body, { childList: true, subtree: true });
    await open({ left: "40px", top: "500px" }, { placement: "bottom" }, 60);
    expect(side()).toBe("top");
  });

  it("chooses anew when the window changes", async () => {
    await open({ left: "40px", top: "370px" }, { placement: "bottom" }, 320);
    await grow(345);
    expect(side()).toBe("bottom");
    await page.viewport(390, 560);
    await settle();
    expect(side()).toBe("top");
    await grow(100);
    expect(side()).toBe("top");
    await page.viewport(390, 760);
    await settle();
    expect(side()).toBe("bottom");
  });

  it("changes sides with its content when that is asked for", async () => {
    await open({ left: "40px", top: "370px" }, { placement: "bottom", shouldFlip: "always" }, 300);
    expect(side()).toBe("bottom");
    await grow(345);
    expect(side()).toBe("top");
    await grow(300);
    expect(side()).toBe("bottom");
  });

  it("does not go to the other side at all without `shouldFlip`", async () => {
    await open({ left: "40px", top: "600px" }, { placement: "bottom", shouldFlip: false }, 300);
    expect(side()).toBe("bottom");
  });
});

describe("a panel that may cover its field (`shouldPush`)", () => {
  it.each([
    ["bottom", "240px", 0],
    ["top", "290px", 0],
    ["bottom", "240px", 300],
    ["top", "290px", 300],
  ] as const)("is seen as a whole in a low window: %s, field at %s, page scrolled by %s", async (from, top, scrolled) => {
    await page.viewport(390, 560);
    const tall = document.createElement("div");
    tall.style.height = "2000px";
    document.body.append(tall);
    window.scrollTo(0, scrolled);
    await open({ left: "40px", top }, { placement: from, shouldPush: true }, 200);
    // Room for it: next to the field, as always.
    const gap = from === "bottom" ? box().top - field().bottom : field().top - box().bottom;
    expect(gap).toBeCloseTo(8, 0);
    for (const size of [380, 536]) {
      await grow(size);
      expect(side()).toBe(from);
      expect(box().height).toBeCloseTo(size, 0);
      if (from === "bottom") expect(box().bottom).toBeCloseTo(560 - 12, 0);
      else expect(box().top).toBeCloseTo(12, 0);
    }
    await grow(700);
    expect([box().top, box().bottom].map(Math.round)).toEqual([12, 548]);
    expect(panel().scrollHeight).toBe(700);
    await grow(200);
    expect(from === "bottom" ? box().top - field().bottom : field().top - box().bottom).toBeCloseTo(gap, 0);
  });

  it("scrolls inside without it", async () => {
    await page.viewport(390, 560);
    await open({ left: "40px", top: "240px" }, { placement: "bottom" }, 380);
    expect(box().top).toBeGreaterThan(field().bottom);
    expect(panel().scrollHeight).toBeGreaterThan(panel().clientHeight);
  });
});

describe("on a scrolled page", () => {
  const scrollDown = () => {
    const tall = document.createElement("div");
    tall.style.height = "4000px";
    document.body.append(tall);
    window.scrollTo(0, 1500);
  };
  // The boxes of the motion are a container of their own while it runs.
  it.each([
    ["bottom", false],
    ["bottom", true],
    ["top", false],
    ["top", true],
  ] as const)("a panel that opens with motion has its place and its room: %s, may cover its field: %s", async (from, shouldPush) => {
    scrollDown();
    await open({ left: "40px", top: from === "bottom" ? "200px" : "500px" }, { placement: from, shouldPush, motion: attachPanelMotion }, 200);
    const room = shouldPush ? 736 : from === "bottom" ? 500 : 480;
    const rooms = new Set<number>();
    const observer = new MutationObserver(() => rooms.add(Math.round(parseFloat(panel().style.maxHeight))));
    observer.observe(panel(), { attributes: true, attributeFilter: ["style"] });
    // Something in it gets another size on its way.
    await grow(260);
    expect(document.getAnimations().length).toBeGreaterThan(0);
    await expect.poll(() => document.getAnimations().length).toBe(0);
    observer.disconnect();
    expect([...rooms]).toEqual([room]);
    expect([side(), panel().offsetHeight]).toEqual([from, 260]);
    expect(from === "bottom" ? box().top - field().bottom : field().top - box().bottom).toBeCloseTo(8, 0);
  });

  it.each([false, true])("a panel in a positioned container has its place and its room (may cover its field: %s)", async (shouldPush) => {
    scrollDown();
    const container = document.createElement("div");
    container.style.cssText = "position: absolute; left: 0; top: 0; width: 100%; height: 3000px";
    document.body.append(container);
    await open({ left: "40px", top: "370px" }, { placement: "bottom", shouldPush }, 200, "height", container);
    expect(container.contains(panel())).toBe(true);
    expect(box().top - field().bottom).toBeCloseTo(8, 0);
    expect(panel().style.maxHeight).toBe(shouldPush ? "736px" : "330px");
    await grow(500);
    expect(side()).toBe("bottom");
    expect(box().bottom).toBeCloseTo(748, 0);
    expect(box().height).toBeCloseTo(shouldPush ? 500 : 330, 0);
  });
});

it("a tooltip keeps its side when its words change", async () => {
  render(() => (
    <div style={{ position: "fixed", left: "40px", top: "60px" }}>
      <TooltipTrigger defaultOpen>
        <Button style={{ width: "100px", height: "40px", padding: "0", border: "0" }}>Copy</Button>
        <Tooltip placement="top">
          <div id="content" style={{ width: "120px", height: "20px" }} />
        </Tooltip>
      </TooltipTrigger>
    </div>
  ));
  await settle();
  const tip = $("[role=tooltip]");
  expect(tip.dataset.placement).toBe("top");
  await grow(70);
  expect(tip.dataset.placement).toBe("top");
});
