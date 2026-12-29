// Things that open from a button (`@rivetjs/cdk/panel-motion`): the panel, its submenus, the mark under the pointer, the tooltip.
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { Dialog, DialogTrigger } from "../dialog/index.tsx";
import { Menu, MenuItem, MenuTrigger, SubmenuTrigger, type SubmenuTriggerProps } from "../menu/index.tsx";
import { Modal } from "../modal/index.tsx";
import { attachGlide, attachPanelMotion, attachTooltipMotion, drillIn } from "../panel-motion/index.ts";
import { attachRowMark } from "../row-mark/index.ts";
import { closedCut } from "../panel-motion/cut.ts";
import { Popover, type PopoverProps } from "../popover/index.tsx";
import { PreviewTrigger } from "../preview-trigger/index.tsx";
import { _resetTooltips } from "../state/tooltip.ts";
import { Tooltip, TooltipTrigger } from "../tooltip/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async (ms = 0) => {
  for (let i = 0; i < 3; i++) await flush();
  if (ms) await wait(ms);
  await flush();
};
const until = async (condition: () => unknown, ms = 3000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const press = (element: Element, pointerType = "mouse") => {
  const { left, top, width, height } = element.getBoundingClientRect();
  const at = { bubbles: true, cancelable: true, composed: true, pointerType, button: 0, clientX: left + width / 2, clientY: top + height / 2, detail: 1 };
  element.dispatchEvent(new PointerEvent("pointerdown", { ...at, buttons: 1 }));
  element.dispatchEvent(new PointerEvent("pointerup", at));
  element.dispatchEvent(new MouseEvent("click", at));
};
const isMoving = (element: Element) => element.getAnimations().length > 0;
/** Placed, and its entrance is over. */
const isThere = (element: HTMLElement | null | undefined) => !!element?.dataset.placement && element.dataset.entering === undefined && !isMoving(element);
const leftovers = (element: HTMLElement) => {
  const boxes = [element.parentElement!, element.parentElement!.parentElement!];
  const { transform, opacity, pointerEvents } = element.style;
  return [transform, opacity, pointerEvents, ...boxes.map((box) => box.style.cssText)].join("");
};
/** What of an element is seen through the boxes around it. */
const seenOf = (element: HTMLElement) => {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (let box = element.parentElement; box; box = box.parentElement) {
    if (getComputedStyle(box).overflowX !== "clip") continue;
    const cut = box.getBoundingClientRect();
    [left, top, right, bottom] = [Math.max(left, cut.left), Math.max(top, cut.top), Math.min(right, cut.right), Math.min(bottom, cut.bottom)];
  }
  return new DOMRect(left, top, right - left, bottom - top);
};

afterEach(async () => {
  cleanup();
  _resetTooltips();
  await flush();
  document.body.replaceChildren();
});

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });

describe("closedCut", () => {
  it("is as wide as the button and a line high, at the edge of the button", () => {
    expect(closedCut(box(100, 150, 300, 200), box(100, 100, 120, 40), "bottom")).toEqual({ left: 0, right: 180, top: 0, bottom: 164, x: 0, y: -12 });
    expect(closedCut(box(0, 100, 300, 200), box(180, 308, 120, 40), "top")).toEqual({ left: 180, right: 0, top: 164, bottom: 0, x: 0, y: 10 });
  });
  it("comes out of the side of a row", () => {
    expect(closedCut(box(200, 100, 200, 300), box(0, 150, 196, 36), "right")).toMatchObject({
      left: 0,
      right: expect.closeTo(110),
      top: 50,
      bottom: 214,
      x: -10,
    });
    expect(closedCut(box(200, 100, 200, 300), box(404, 150, 196, 36), "left")).toMatchObject({ left: expect.closeTo(110), right: 0, x: 10 });
  });
  it("comes out of the edge of a button it lies on", () => {
    const over = { left: 0, right: 180, x: 0, y: 0 };
    expect(closedCut(box(100, 40, 300, 200), box(100, 100, 120, 40), "bottom")).toEqual({ ...over, top: 100, bottom: 64 });
    expect(closedCut(box(100, 40, 300, 200), box(100, 100, 120, 40), "top")).toEqual({ ...over, top: 24, bottom: 140 });
    // The button is at the other end of the panel.
    expect(closedCut(box(100, 0, 300, 200), box(100, 180, 120, 40), "bottom")).toEqual({ ...over, top: 164, bottom: 0 });
  });
  it("keeps a visible part around a point, and next to a button that is off to the side", () => {
    const point = closedCut(box(100, 100, 200, 200), box(200, 100, 0, 0), "bottom");
    expect(200 - point.left - point.right).toBe(40);
    const off = closedCut(box(100, 100, 200, 200), box(600, 60, 40, 40), "bottom");
    expect(200 - off.left - off.right).toBe(40);
  });
});

function Panel(props: Partial<PopoverProps> & { at?: string; panelStyle?: string; defaultOpen?: boolean }) {
  return (
    <div style={{ position: "fixed", ...Object.fromEntries((props.at ?? "left:40px;top:40px").split(";").map((part) => part.split(":"))) }}>
      <DialogTrigger defaultOpen={props.defaultOpen}>
        <Button>
          Open <i data-shared="picture" style={{ display: "inline-block", width: "20px", height: "20px" }} />
        </Button>
        <Popover motion={attachPanelMotion} placement={props.placement} style={{ width: "300px", height: "200px", background: "white" }}>
          <Dialog aria-label="Panel">
            {props.children as never}
            <button id="inside">Inside</button>
          </Dialog>
        </Popover>
      </DialogTrigger>
    </div>
  );
}
const panel = () => $(".rv-Popover");
const button = () => $(".rv-Button")!;

describe("a panel", () => {
  it("runs out of its button and leaves nothing behind", async () => {
    render(() => <Panel />);
    press(button());
    await settle();
    expect(panel()).toHaveProperty("dataset.motion", "true");
    expect(isMoving(panel()!)).toBe(true);
    expect($("[data-panel-shadow]")).not.toBeNull();
    const seen = seenOf(panel()!);
    expect(seen.width).toBeLessThan(panel()!.offsetWidth * 0.7);
    expect(seen.height).toBeLessThan(120);
    // Its full size and its place are there already, also for whoever measures it.
    expect(panel()!.offsetWidth).toBe(300);
    expect(getComputedStyle(button()).opacity).toBe("1");
    await until(() => isThere(panel()));
    await settle(20);
    expect(leftovers(panel()!)).toBe("");
    expect($("[data-panel-shadow]")).toBeNull();
    expect(panel()!.dataset.entering).toBeUndefined();
  });

  it("shows its beginning also when the page is busy before the first picture", async () => {
    render(() => <Panel />);
    // As a phone does that calls up its keyboard: between the start of the motion and the next frame.
    const busy = new MutationObserver(() => {
      if (!$("[data-panel-shadow]")) return;
      busy.disconnect();
      const start = performance.now();
      while (performance.now() - start < 150);
      // And the panel has another size after it: the way is measured again.
      panel()!.style.height = "190px";
    });
    busy.observe(document.body, { childList: true, subtree: true });
    press(button());
    await until(() => $("[data-panel-shadow]"));
    for (let i = 0; i < 2; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
    expect(seenOf(panel()!).height).toBeLessThan(110);
    await until(() => isThere(panel()));
    await settle(20);
    expect(leftovers(panel()!)).toBe("");
  });

  it.each(["top", "bottom", "left", "right"] as const)("comes from its button when it is on the %s", async (placement) => {
    render(() => <Panel at="left:360px;top:260px" placement={placement} />);
    press(button());
    await settle();
    const side = panel()!.dataset.placement!;
    const { m41, m42 } = new DOMMatrixReadOnly(panel()!.getAnimations()[0]!.effect!.constructor && getComputedStyle(panel()!).transform);
    // Towards the button: down when it is above, and so on.
    const towards = { top: m42, bottom: -m42, left: m41, right: -m41 }[side]!;
    expect(towards).toBeGreaterThan(0);
  });

  it("comes from the side it has been flipped to", async () => {
    render(() => <Panel at="left:40px;bottom:10px" placement="bottom" />);
    press(button());
    await settle();
    expect(panel()!.dataset.placement).toBe("top");
    expect(new DOMMatrixReadOnly(getComputedStyle(panel()!).transform).m42).toBeGreaterThan(0);
  });

  it("turns round from where it is", async () => {
    render(() => <Panel />);
    press(button());
    await settle(70);
    const before = panel()!.getBoundingClientRect().top;
    const seen = Number(getComputedStyle(panel()!).opacity);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    $("#inside")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(panel()!.inert).toBe(true);
    expect(Math.abs(panel()!.getBoundingClientRect().top - before)).toBeLessThan(3);
    expect(Math.abs(Number(getComputedStyle(panel()!).opacity) - seen)).toBeLessThan(0.25);
    press(button());
    await settle();
    expect(panel()!.inert).toBe(false);
    await until(() => isThere(panel()));
    await settle(20);
    expect(leftovers(panel()!)).toBe("");
  });

  it("gives focus back at once, not when it is gone", async () => {
    render(() => <Panel />);
    button().focus();
    press(button());
    await until(() => isThere(panel()));
    $("#inside")!.focus();
    $("#inside")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    expect(panel()).not.toBeNull();
    expect(document.activeElement).toBe(button());
    await until(() => !panel());
    await settle(30);
    expect(document.activeElement).toBe(button());
  });

  it("fades when its button is gone", async () => {
    render(() => <Panel />);
    press(button());
    await until(() => isThere(panel()));
    button().style.display = "none";
    $("#inside")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(seenOf(panel()!).height).toBe(panel()!.offsetHeight);
    await until(() => !panel());
  });

  it("stands where the button is at rest, not where it is while it is pressed", async () => {
    render(() => <Panel />);
    const { bottom, left } = button().getBoundingClientRect();
    button().style.transform = "scale(0.8)";
    press(button());
    await until(() => isThere(panel()));
    expect(panel()!.getBoundingClientRect().top).toBeCloseTo(bottom + 8, 0);
    button().style.transform = "";
    dispatchEvent(new Event("resize"));
    await settle(50);
    expect(panel()!.getBoundingClientRect().top).toBeCloseTo(bottom + 8, 0);
    expect(left).toBe(40);
  });

  it("closes at once when it is not drawn", async () => {
    render(() => <Panel />);
    press(button());
    await until(() => isThere(panel()));
    panel()!.style.display = "none";
    panel()!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    // Shorter than any way back, the plain fade included.
    await settle(40);
    expect(panel()).toBeNull();
  });

  it("is simply there when it starts open", async () => {
    render(() => <Panel defaultOpen />);
    await settle();
    expect(panel()).not.toBeNull();
    expect(isMoving(panel()!)).toBe(false);
    $("#inside")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(isMoving(panel()!)).toBe(true);
    await until(() => !panel());
  });

  it("lets a shared part grow out of the button", async () => {
    render(() => (
      <Panel>
        <b data-shared="picture" style={{ display: "block", width: "60px", height: "60px" }} />
      </Panel>
    ));
    const small = button().querySelector<HTMLElement>("[data-shared]")!;
    const from = small.getBoundingClientRect();
    press(button());
    await settle();
    const big = panel()!.querySelector<HTMLElement>("[data-shared]")!;
    const start = $("[data-panel-front] [data-shared]")!.getBoundingClientRect();
    expect(big.style.opacity).toBe("0");
    expect(Math.abs(start.left - from.left)).toBeLessThan(20);
    expect(start.width).toBeLessThan(45);
    await until(() => isThere(panel()));
    await settle(20);
    expect(big.style.opacity).toBe("");
    expect($("[data-panel-front]")).toBeNull();
    // The button keeps its own all the time.
    expect(small.style.opacity).toBe("");
    $("#inside")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(small.style.opacity).toBe("");
    await until(() => !panel());
    expect($("[data-panel-front]")).toBeNull();
  });

  it("ends as the last press says, however often it is pressed", async () => {
    render(() => <Panel />);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let isOpen = false;
    for (let i = 0; i < 24; i++) {
      if (isOpen) $("#inside")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      else press(button());
      isOpen = !isOpen;
      await settle(random() * 160);
    }
    await until(() => !panel());
    expect($("[data-panel-shadow]")).toBeNull();
    press(button());
    await until(() => isThere(panel()));
    await settle(20);
    expect(leftovers(panel()!)).toBe("");
  });
});

describe("a panel in something else that opens", () => {
  const Inner = () => (
    <DialogTrigger>
      <Button id="inner">More</Button>
      <Popover motion={attachPanelMotion} class="inner" style={{ width: "160px", height: "80px", background: "white" }}>
        <Dialog aria-label="Inner">Inner words</Dialog>
      </Popover>
    </DialogTrigger>
  );
  const inner = () => $(".inner");

  it("opens on another panel, and Escape closes one at a time", async () => {
    render(() => (
      <Panel>
        <Inner />
      </Panel>
    ));
    // A real press leaves the focus on the button.
    button().focus();
    press(button());
    await until(() => isThere(panel()));
    $("#inner")!.focus();
    press($("#inner")!);
    await until(() => isThere(inner()));
    await settle(20);
    expect(leftovers(inner()!)).toBe("");
    const escape = () => document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    escape();
    await until(() => !inner());
    expect(panel()).not.toBeNull();
    expect(panel()!.contains(document.activeElement)).toBe(true);
    escape();
    await until(() => !panel());
    expect(document.activeElement).toBe(button());
  });

  it("opens in a dialog and gives focus back into it", async () => {
    render(() => (
      <DialogTrigger defaultOpen>
        <Button>Open</Button>
        <Modal>
          <Dialog aria-label="Outer">
            <Inner />
          </Dialog>
        </Modal>
      </DialogTrigger>
    ));
    // A dialog takes the focus once more half a second after it opened when nothing has it (VoiceOver on iOS): not in the frame between
    // the panel and its button.
    await settle(600);
    $("#inner")!.focus();
    press($("#inner")!);
    await until(() => isThere(inner()));
    const { left, top, width, height } = inner()!.getBoundingClientRect();
    expect(inner()!.contains(document.elementFromPoint(left + width / 2, top + height / 2))).toBe(true);
    document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    await until(() => !inner());
    expect(document.activeElement).toBe($("#inner"));
    expect($("[aria-label=Outer]")).not.toBeNull();
  });

  it("scrolls a long list, and keeps its place through closing halfway", async () => {
    render(() => (
      <Panel>
        <div id="list" style={{ height: "120px", overflow: "auto" }}>
          <div style={{ height: "2000px" }} />
        </div>
      </Panel>
    ));
    press(button());
    await settle();
    // Already on the way.
    $("#list")!.scrollTop = 300;
    await until(() => isThere(panel()));
    expect($("#list")!.scrollTop).toBe(300);
    press(button());
    await settle(30);
    press(button());
    await until(() => isThere(panel()));
    expect($("#list")!.scrollTop).toBe(300);
  });
});

describe("a card", () => {
  it("stays at its trigger when there is a button on it", async () => {
    render(() => (
      <div style={{ position: "fixed", left: "20px", top: "20px" }}>
        <PreviewTrigger delay={0}>
          <Button id="name" style={{ width: "80px", height: "30px" }}>
            Kim
          </Button>
          <Popover motion={attachPanelMotion} placement="bottom start" aria-label="Kim" style={{ width: "200px", padding: "16px" }}>
            <Button id="write" style={{ width: "100%" }}>
              Write
            </Button>
          </Popover>
        </PreviewTrigger>
      </div>
    ));
    $("#name")!.focus();
    $("#name")!.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    await until(() => isThere(panel()));
    await settle(50);
    expect(panel()!.getBoundingClientRect().top).toBe(58);
    expect(panel()!.getBoundingClientRect().left).toBe(20);
    expect($("#name")!.getAttribute("aria-expanded")).toBe("true");
    expect($("#write")!.hasAttribute("aria-expanded")).toBe(false);
  });
});

const ROW = { height: "36px", display: "block" };
function Files(props: { drillIn?: SubmenuTriggerProps["drillIn"]; onAction?: (key: unknown) => void }) {
  const Sheet = (sheet: { children: unknown }) => (
    <Popover motion={attachPanelMotion} style={{ width: "200px", background: "white", overflow: "auto" }}>
      {sheet.children as never}
    </Popover>
  );
  return (
    <div style={{ position: "fixed", left: "20px", top: "20px" }}>
      <MenuTrigger>
        <Button>More</Button>
        <Sheet>
          <Menu aria-label="File" rowMark={attachRowMark} onAction={props.onAction} style={{ padding: "4px", position: "relative" }}>
            <MenuItem id="rename" style={ROW}>
              Rename
            </MenuItem>
            <MenuItem id="copy" style={ROW}>
              Copy
            </MenuItem>
            <SubmenuTrigger drillIn={props.drillIn}>
              <MenuItem id="move" style={ROW}>
                Move to
              </MenuItem>
              <Sheet>
                <Menu aria-label="Folders" onAction={props.onAction} style={{ padding: "4px" }}>
                  {["reports", "contracts", "invoices", "archive", "drafts"].map((id) => (
                    <MenuItem id={id} style={ROW}>
                      {id}
                    </MenuItem>
                  ))}
                </Menu>
              </Sheet>
            </SubmenuTrigger>
          </Menu>
        </Sheet>
      </MenuTrigger>
    </div>
  );
}
const inside: SubmenuTriggerProps["drillIn"] = (row, isRootOpen) => {
  // A finger, whatever this browser says it has.
  const own = window.matchMedia;
  window.matchMedia = ((query: string) => (query.includes("coarse") ? { matches: true } : own.call(window, query))) as typeof matchMedia;
  try {
    return drillIn(row, isRootOpen);
  } finally {
    window.matchMedia = own;
  }
};
const rowOf = (text: string) => [...document.querySelectorAll<HTMLElement>('[role="menuitem"]')].find((row) => row.textContent!.trim() === text)!;
const panels = () => [...document.querySelectorAll<HTMLElement>(".rv-Popover")];

describe("a submenu in the panel of its parent", () => {
  const open = async () => {
    press(button());
    await until(() => panels().length === 1 && isThere(panels()[0]));
    await settle(20);
    press(rowOf("Move to"), "touch");
    await settle();
  };

  it("takes the place of the other rows; the pressed row rises and leads back", async () => {
    render(() => <Files drillIn={inside} />);
    await open();
    const [ground, sub] = panels();
    const natural = 3 * 36 + 8;
    await until(() => isThere(sub));
    await settle(20);
    expect(ground!.offsetHeight).toBe(4 + 36 + 5 * 36 + 8);
    expect(Math.round(rowOf("Move to").getBoundingClientRect().top - ground!.getBoundingClientRect().top)).toBe(4);
    expect(Math.round(sub!.getBoundingClientRect().top - rowOf("Move to").getBoundingClientRect().bottom)).toBe(0);
    expect(sub!.offsetWidth).toBe(ground!.offsetWidth);
    expect(sub!.checkVisibility({ opacityProperty: true })).toBe(true);
    expect(rowOf("Rename").inert).toBe(true);
    expect(leftovers(ground!)).toBe("");
    expect($("[data-panel-shadow]")).toBeNull();

    press(rowOf("Move to"), "touch");
    await until(() => panels().length === 1);
    await settle(20);
    expect(ground!.offsetHeight).toBe(natural);
    expect(rowOf("Rename").inert).toBe(false);
    expect(rowOf("Rename").style.opacity).toBe("");
    expect(rowOf("Move to").style.transform).toBe("");
    expect(document.activeElement === rowOf("Move to") || ground!.contains(document.activeElement)).toBe(true);
  });

  it("closes with everything when a folder is chosen", async () => {
    const onAction = vi.fn();
    render(() => <Files drillIn={inside} onAction={onAction} />);
    await open();
    await until(() => isThere(panels()[1]));
    press(rowOf("contracts"), "touch");
    expect(onAction).toHaveBeenCalledWith("contracts");
    await settle();
    expect(panels()).toHaveLength(2);
    expect(isMoving(panels()[1]!)).toBe(true);
    await until(() => panels().length === 0);
    press(button());
    await until(() => panels().length === 1 && isThere(panels()[0]));
    expect(rowOf("Rename").inert).toBe(false);
  });

  it("turns round halfway", async () => {
    render(() => <Files drillIn={inside} />);
    await open();
    await wait(90);
    const before = rowOf("Move to").getBoundingClientRect().top;
    press(rowOf("Move to"), "touch");
    await settle();
    expect(Math.abs(rowOf("Move to").getBoundingClientRect().top - before)).toBeLessThan(12);
    await until(() => panels().length === 1);
    expect(panels()[0]!.offsetHeight).toBe(3 * 36 + 8);
  });

  it("is not chosen from by the touch that opened it, when nothing moves", async () => {
    const own = window.matchMedia;
    const calm = vi
      .spyOn(window, "matchMedia")
      .mockImplementation((query) => (query.includes("reduce") ? { ...own.call(window, query), matches: true } : own.call(window, query)));
    render(() => <Files drillIn={inside} />);
    await open();
    const sub = panels()[1]!;
    // There at once: a click that follows would land on it.
    expect(getComputedStyle(sub).pointerEvents).toBe("none");
    await until(() => getComputedStyle(sub).pointerEvents === "auto");
    expect(sub.checkVisibility({ opacityProperty: true })).toBe(true);
    calm.mockRestore();
  });

  it("opens beside its parent where there is room", async () => {
    render(() => <Files drillIn={() => null} />);
    press(button());
    await until(() => panels().length === 1 && isThere(panels()[0]));
    press(rowOf("Move to"));
    await until(() => panels().length === 2 && isThere(panels()[1]));
    expect(panels()[1]!.getBoundingClientRect().left).toBeGreaterThanOrEqual(panels()[0]!.getBoundingClientRect().right - 1);
  });
});

describe("the mark under the pointer", () => {
  it("glides from row to row, and keys put it away", async () => {
    // The mark is drawn by the styles of the list.
    document.body.insertAdjacentHTML("beforeend", `<style>[data-row-mark]::before { content: ""; position: absolute; }</style>`);
    render(() => <Files />);
    press(button());
    await until(() => panels().length === 1 && isThere(panels()[0]));
    const list = $('[role="menu"]')!;
    const over = (row: HTMLElement, pointerType = "mouse") => row.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType }));
    over(rowOf("Rename"), "touch");
    expect(list.dataset.rowMark).toBe("");
    over(rowOf("Rename"));
    expect(list.dataset.rowMark).toBe("on");
    expect(list.style.getPropertyValue("--rv-row-mark-top")).toBe("4.00px");
    const gliding = () => list.getAnimations({ subtree: true }).filter((animation) => (animation.effect as KeyframeEffect).pseudoElement === "::before");
    expect(gliding()).toHaveLength(0);
    over(rowOf("Copy"));
    expect(list.style.getPropertyValue("--rv-row-mark-top")).toBe("40.00px");
    expect(gliding()).toHaveLength(1);
    over(rowOf("Rename"));
    expect(gliding()).toHaveLength(1);
    rowOf("Rename").dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
    expect(list.dataset.rowMark).toBe("");
  });
});

describe("one tooltip for many small things", () => {
  const box = (left: number, words = "3 on Mar 4") => {
    const element = document.createElement("div");
    element.style.cssText = `position:fixed;top:100px;left:${left}px;padding:8px;font:12px/16px monospace;white-space:nowrap`;
    element.textContent = words;
    document.body.append(element);
    return element;
  };
  const middle = (element: Element) => {
    const { left, width } = element.getBoundingClientRect();
    return left + width / 2;
  };

  it("glides to the next place with the new words, and leaves nothing behind", async () => {
    const tip = box(100);
    const glide = attachGlide(tip);
    const from = middle(tip);
    glide.move(() => {
      tip.textContent = "No commits on Mar 5";
      tip.style.left = "160px";
    });
    expect(tip.textContent).toBe("No commits on Mar 5");
    expect(Math.abs(middle(tip) - from)).toBeLessThan(1);
    await wait(60);
    const on = middle(tip);
    expect(on).toBeGreaterThan(from + 5);
    // The next place comes on the way: from where it is.
    glide.move(() => (tip.style.left = "100px"));
    expect(Math.abs(middle(tip) - on)).toBeLessThan(20);
    await until(() => !isMoving(tip));
    expect(tip.style.translate).toBe("");
    expect(tip.getBoundingClientRect().left).toBe(100);
    tip.remove();
  });

  it("does not stop for a frame when the next place comes on the way", async () => {
    const tip = box(100);
    const glide = attachGlide(tip);
    glide.move(() => (tip.style.left = "200px"));
    await wait(50);
    const clock = vi.spyOn(performance, "now").mockReturnValue(performance.now());
    const on = middle(tip);
    glide.move(() => (tip.style.left = "220px"));
    const now = middle(tip);
    clock.mockRestore();
    expect(now - on).toBeGreaterThan(4);
    await until(() => !isMoving(tip));
    tip.remove();
  });

  it("stands there at once when the next place is far away", () => {
    const tip = box(10);
    const glide = attachGlide(tip);
    glide.move(() => (tip.style.left = "700px"));
    expect(tip.getBoundingClientRect().left).toBe(700);
    expect(isMoving(tip)).toBe(false);
    tip.remove();
  });
});

describe("a tooltip", () => {
  const tips = () => [...document.querySelectorAll<HTMLElement>('[role="tooltip"]')];
  const enter = (element: Element) => {
    document.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse" }));
    element.dispatchEvent(new PointerEvent("pointerenter", { pointerType: "mouse" }));
    element.dispatchEvent(new PointerEvent("pointerover", { bubbles: true, pointerType: "mouse" }));
  };
  it("comes from its button, and slides to the next one", async () => {
    const tip = { position: "absolute", background: "white", padding: "4px" } as const;
    render(() => (
      <div style={{ position: "fixed", left: "200px", top: "200px", display: "flex" }}>
        {["Bold", "A much longer text"].map((text) => (
          <TooltipTrigger delay={0} closeDelay={400}>
            <Button style={{ width: "40px", height: "40px" }}>{text[0]}</Button>
            <Tooltip motion={attachTooltipMotion} style={tip}>
              {text}
            </Tooltip>
          </TooltipTrigger>
        ))}
      </div>
    ));
    const [first, second] = [...document.querySelectorAll(".rv-Button")];
    // Without the skip the cdk asks for between warm tooltips, as the ui layer does it.
    enter(first!);
    await until(() => tips().length === 1);
    await settle(200);
    expect(leftovers(tips()[0]!)).toBe("");
    enter(second!);
    await until(() => tips().some((element) => element.textContent === "A much longer text"));
    await settle(400);
    expect(tips()).toHaveLength(1);
    expect(leftovers(tips()[0]!)).toBe("");
  });

  it("hands its box over", async () => {
    document.body.innerHTML = `<div id="a" style="position:absolute;left:100px;top:100px;width:60px;height:30px;background:white">Old</div>
      <div id="b" style="position:absolute;left:160px;top:100px;width:120px;height:30px;background:white">New words</div>`;
    const source = { anchor: () => null, trigger: () => null, placement: () => "top" as const };
    const [a, b] = [$("#a")!, $("#b")!];
    const old = attachTooltipMotion(a, source);
    const next = attachTooltipMotion(b, source);
    await old.open();
    const gone = old.close();
    const there = next.open();
    const skin = b.previousElementSibling as HTMLElement;
    expect(skin.offsetWidth).toBe(180);
    expect(seenOf(skin)).toMatchObject({ left: 100, height: 30 });
    expect(seenOf(skin).width).toBeCloseTo(60, 0);
    expect(getComputedStyle(b).backgroundColor).toBe("rgba(0, 0, 0, 0)");
    // Safari holds a delayed animation back while the page is busy.
    expect(b.getAnimations().map(({ effect }) => effect!.getTiming().delay)).not.toContainEqual(expect.not.closeTo(0));
    await gone;
    await there;
    expect(document.querySelectorAll("body > div")).toHaveLength(2);
    expect(getComputedStyle(b).backgroundColor).toBe("rgb(255, 255, 255)");
    expect(leftovers(b)).toBe("");
  });
});
