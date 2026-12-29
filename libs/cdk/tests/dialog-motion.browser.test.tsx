// Dialogs that come out of what was pressed (`@rivetjs/cdk/modal/motion`): the way, turning round, what they fold into, their height.
import { afterEach, describe, expect, it } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { Button } from "../button/index.tsx";
import { Dialog, DialogTrigger, type DialogRenderProps } from "../dialog/index.tsx";
import { Menu, MenuItem, MenuTrigger } from "../menu/index.tsx";
import { Modal, ModalOverlay } from "../modal/index.tsx";
import { attachDialogMotion, wayTo } from "../modal/motion.ts";
import { Popover } from "../popover/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const settle = async (ms = 0) => {
  for (let i = 0; i < 3; i++) await flush();
  if (ms) await wait(ms);
  await flush();
};
const until = async (condition: () => unknown, ms = 3000) => {
  const end = performance.now() + ms;
  // An opening begins a moment after the press.
  await settle();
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
const escape = (element: Element) => element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
const overlay = () => $("[data-test=overlay]");
const modal = () => $("[data-test=modal]");
const dialog = () => $("[role=dialog]");
const opener = () => $("#open")!;
const page = () => $("[data-dialog-page]");
/** Everything that moves, held where it begins. */
const atStart = () => {
  for (const animation of document.getAnimations()) {
    animation.pause();
    animation.currentTime = 0;
  }
};
const isMoving = () => document.getAnimations().length > 0;
const isThere = () => !!overlay() && !page() && overlay()!.dataset.entering === undefined && !isMoving();
const untilThere = async () => {
  await until(isThere);
  // An animation is over a moment before the page hears of it.
  for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
};
/** Inline styles the test did not write itself (`data-own`), and layers of the motion. */
const leftovers = () => {
  const boxes: HTMLElement[] = [];
  for (let box = dialog()!.parentElement!; box !== modal(); box = box.parentElement!) boxes.push(box);
  const extra = [overlay()!, modal()!, dialog()!].flatMap((element) => {
    const own = document.createElement("i");
    own.style.cssText = element.dataset.own!;
    const names = [
      "transform",
      "opacity",
      "position",
      "left",
      "top",
      "width",
      "height",
      "min-width",
      "min-height",
      "margin",
      "pointer-events",
      "background-color",
      "overflow",
      "overflow-y",
    ];
    return names.filter((name) => element.style.getPropertyValue(name) !== own.style.getPropertyValue(name)).map((name) => `${element.dataset.test} ${name}`);
  });
  const layers = document.querySelectorAll("[data-dialog-page], [data-panel-shadow]").length;
  return [...extra, ...boxes.map((box) => box.style.cssText).filter((css) => css && css !== "display: contents;"), layers || ""].join("");
};
const seenOf = (element: HTMLElement) => {
  let { left, top, right, bottom } = element.getBoundingClientRect();
  for (let box = element.parentElement; box; box = box.parentElement) {
    if (getComputedStyle(box).overflowX !== "clip") continue;
    const cut = box.getBoundingClientRect();
    [left, top, right, bottom] = [Math.max(left, cut.left), Math.max(top, cut.top), Math.min(right, cut.right), Math.min(bottom, cut.bottom)];
  }
  return new DOMRect(left, top, right - left, bottom - top);
};
const opacityOf = (element: Element) => Number(getComputedStyle(element).opacity);

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });

describe("wayTo", () => {
  it("stays where it is when what was pressed is behind it", () => {
    expect(wayTo(box(100, 100, 400, 300), box(200, 200, 80, 40))).toEqual({ x: 0, y: 0, left: 100, top: 100, right: 220, bottom: 160 });
  });
  it("moves only as far as the opening has to", () => {
    expect(wayTo(box(100, 100, 400, 300), box(450, 20, 80, 40))).toEqual({ x: 30, y: -80, left: 320, top: 0, right: 0, bottom: 260 });
  });
  it("closes into a line", () => {
    expect(wayTo(box(100, 100, 400, 300), box(50, 200, 500, 0))).toMatchObject({ left: 0, right: 0, top: 100, bottom: 200, y: 0 });
  });
});

const PLACES: Record<string, string> = {
  center: "align-items:center;justify-content:center",
  top: "align-items:flex-start;justify-content:center",
  bottom: "align-items:flex-end;justify-content:center",
  full: "align-items:stretch;justify-content:stretch",
};
interface PartsProps {
  at?: string;
  place?: string;
  overlayStyle?: string;
  modalStyle?: string;
  dialogStyle?: string;
  origin?: () => Element | null;
  isOpen?: () => boolean;
  onOpenChange?: (isOpen: boolean) => void;
  children?: unknown;
  content?: (options: DialogRenderProps) => unknown;
}
const styleOf = (text: string) =>
  Object.fromEntries(
    text
      .split(";")
      .filter(Boolean)
      .map((part) => part.split(/:(.*)/s).slice(0, 2)),
  );
const Parts = (props: PartsProps) => {
  const full = props.place === "full";
  const size = full ? "width:100%;height:100%" : "width:400px;height:300px";
  const own = {
    overlay: props.overlayStyle ?? `position:fixed;inset:0;display:flex;background:rgba(0, 0, 0, 0.4);${PLACES[props.place ?? "center"]}`,
    modal: props.modalStyle ?? `position:relative;${full ? "width:100%" : ""}`,
    dialog: props.dialogStyle ?? `background:white;border-radius:24px;box-shadow:0 2px 8px black;box-sizing:border-box;position:relative;${size}`,
  };
  return (
    <ModalOverlay
      motion={attachDialogMotion}
      origin={props.origin}
      isOpen={props.isOpen as never}
      onOpenChange={props.onOpenChange}
      isDismissable
      data-test="overlay"
      data-own={own.overlay}
      style={styleOf(own.overlay)}
    >
      <Modal data-test="modal" data-own={own.modal} style={styleOf(own.modal)}>
        <Dialog aria-label="Test" data-test="dialog" data-own={own.dialog} style={styleOf(own.dialog)}>
          {(options: DialogRenderProps) => (props.content ? props.content(options) : (props.children ?? <button id="inside">Inside</button>)) as never}
        </Dialog>
      </Modal>
    </ModalOverlay>
  );
};
const Example = (props: PartsProps & { defaultOpen?: boolean }) => (
  <div style={{ position: "fixed", ...styleOf(props.at ?? "left:20px;top:20px") }}>
    <DialogTrigger defaultOpen={props.defaultOpen}>
      <Button id="open" style={{ width: "120px", height: "40px", borderRadius: "20px", padding: "0" }}>
        Open
      </Button>
      <Parts {...props} />
    </DialogTrigger>
  </div>
);

describe("a dialog", () => {
  it.each(Object.keys(PLACES))("comes out of its button and leaves nothing behind (%s)", async (place) => {
    render(() => <Example place={place} />);
    const { left, top, width, height } = opener().getBoundingClientRect();
    press(opener());
    await settle();
    expect(overlay()!.dataset.motion).toBe("true");
    atStart();
    const seen = seenOf(dialog()!);
    expect(Math.abs(seen.left - left)).toBeLessThan(12);
    expect(Math.abs(seen.top - top)).toBeLessThan(12);
    expect(seen.width).toBeLessThan(width + 60);
    expect(seen.height).toBeLessThan(height + 60);
    for (const animation of document.getAnimations()) animation.play();
    // What was pressed is as it was.
    expect(getComputedStyle(opener()).opacity).toBe("1");
    expect(getComputedStyle(opener()).visibility).toBe("visible");
    expect(page()).not.toBeNull();
    const size = [dialog()!.offsetWidth, dialog()!.offsetHeight];
    await untilThere();
    expect(leftovers()).toBe("");
    expect([dialog()!.offsetWidth, dialog()!.offsetHeight]).toEqual(size);
    escape($("#inside")!);
    await until(() => !overlay());
    expect(document.querySelectorAll("[data-dialog-page], [data-panel-shadow]").length).toBe(0);
  });

  it("does not move its content's place: layout is final from the start", async () => {
    render(() => <Example />);
    press(opener());
    await settle();
    const [left, top] = [dialog()!.offsetWidth, dialog()!.offsetHeight];
    expect([left, top]).toEqual([400, 300]);
    const way = new DOMMatrixReadOnly(getComputedStyle(dialog()!).transform);
    const rest = { left: (innerWidth - 400) / 2, top: (innerHeight - 300) / 2 };
    // Only as far as the opening needs to lie on the button.
    expect(Math.abs(way.m41)).toBeLessThanOrEqual(Math.max(0, rest.left - 20) + 1);
    expect(Math.abs(way.m42)).toBeLessThanOrEqual(Math.max(0, rest.top - 20) + 1);
  });

  it("moves with transform and opacity only", async () => {
    render(() => <Example />);
    press(opener());
    await settle();
    const names = new Set(
      document.getAnimations().flatMap((animation) => (animation.effect as KeyframeEffect).getKeyframes().flatMap((frame) => Object.keys(frame))),
    );
    for (const name of ["offset", "computedOffset", "easing", "composite"]) names.delete(name);
    expect([...names].sort()).toEqual(["opacity", "transform"]);
  });

  it("turns round from where it is, both ways", async () => {
    render(() => <Example />);
    press(opener());
    await settle(90);
    const before = seenOf(dialog()!);
    const light = opacityOf(page()!);
    escape($("#inside")!);
    await settle();
    expect(overlay()!.inert).toBe(true);
    const after = seenOf(dialog()!);
    expect(Math.abs(after.width - before.width)).toBeLessThan(60);
    expect(Math.abs(after.top - before.top)).toBeLessThan(40);
    expect(Math.abs(opacityOf(page()!) - light)).toBeLessThan(0.25);
    await settle(30);
    press(opener());
    await settle();
    expect(overlay()!.inert).toBe(false);
    await untilThere();
    expect(leftovers()).toBe("");
  });

  it("gives focus back at once, and takes it again when it is opened on its way out", async () => {
    render(() => <Example />);
    opener().focus();
    press(opener());
    await untilThere();
    $("#inside")!.focus();
    escape($("#inside")!);
    await settle();
    await new Promise(requestAnimationFrame);
    await new Promise(requestAnimationFrame);
    expect(overlay()).not.toBeNull();
    expect(document.activeElement).toBe(opener());
    press(opener());
    await untilThere();
    expect(overlay()!.contains(document.activeElement)).toBe(true);
  });

  it("keeps the last moment until it is taken away, and light goes one way", async () => {
    render(() => <Example />);
    press(opener());
    await untilThere();
    escape($("#inside")!);
    await settle();
    const light: number[] = [];
    while (overlay()) {
      if (page()) light.push(opacityOf(page()!));
      else throw new Error("the page is not dimmed any more, but the dialog is still there");
      await new Promise(requestAnimationFrame);
    }
    expect(light.length).toBeGreaterThan(3);
    for (let i = 1; i < light.length; i++) expect(light[i]).toBeLessThanOrEqual(light[i - 1]! + 0.001);
  });

  it("rises and fades when its button is gone", async () => {
    render(() => <Example />);
    press(opener());
    await untilThere();
    opener().style.display = "none";
    escape($("#inside")!);
    await settle(40);
    expect(seenOf(dialog()!).height).toBeCloseTo(300, 0);
    expect(opacityOf(dialog()!)).toBeLessThan(1);
    await until(() => !overlay());
  });

  it("is simply there when it starts open, and closes with its motion", async () => {
    render(() => <Example defaultOpen />);
    await settle();
    expect(overlay()).not.toBeNull();
    expect(isMoving()).toBe(false);
    escape($("#inside")!);
    await settle();
    expect(isMoving()).toBe(true);
    await until(() => !overlay());
  });

  it("opened by code: rises, or comes out of its `origin`", async () => {
    const isOpen = signal(false);
    const withOrigin = signal(false);
    render(() => (
      <>
        <i id="row" style={{ position: "fixed", left: "10px", top: "400px", width: "200px", height: "36px" }} />
        <Parts isOpen={isOpen} onOpenChange={(value) => isOpen.set(value)} origin={() => (withOrigin() ? $("#row") : null)} />
      </>
    ));
    isOpen.set(true);
    await settle();
    expect(seenOf(dialog()!).height).toBeCloseTo(300, 0);
    await untilThere();
    isOpen.set(false);
    await until(() => !overlay());
    withOrigin.set(true);
    isOpen.set(true);
    await settle();
    expect(seenOf(dialog()!).height).toBeLessThan(90);
    await untilThere();
  });

  it("an own animation of the app wins", async () => {
    const sheet = document.createElement("style");
    sheet.textContent = "@keyframes own { from { opacity: 0 } } [data-test=modal][data-entering] { animation: own 60ms }";
    document.head.append(sheet);
    render(() => <Example />);
    press(opener());
    await settle();
    expect(overlay()!.hasAttribute("data-motion")).toBe(false);
    expect(page()).toBeNull();
    expect(document.getAnimations().map((animation) => (animation as CSSAnimation).animationName)).toEqual(["own"]);
    await untilThere();
    escape($("#inside")!);
    await until(() => !overlay());
    sheet.remove();
  });

  it("scrolls with its page: a dialog higher than the window stays where it was scrolled to", async () => {
    render(() => (
      <Example
        overlayStyle="position:fixed;inset:0;overflow-y:auto;background:rgba(0, 0, 0, 0.4)"
        dialogStyle="background:white;border-radius:24px;width:300px;height:2000px"
      />
    ));
    press(opener());
    await untilThere();
    overlay()!.scrollTop = 500;
    await settle();
    expect([overlay()!.scrollTop, overlay()!.scrollHeight, getComputedStyle(overlay()!).overflowY]).toEqual([500, 2000, "auto"]);
    const { top } = dialog()!.getBoundingClientRect();
    escape($("#inside")!);
    await settle();
    expect(overlay()!.scrollTop).toBe(500);
    expect(Math.abs(dialog()!.getBoundingClientRect().top - top)).toBeLessThan(600);
    press(opener());
    await untilThere();
    expect(overlay()!.scrollTop).toBe(500);
    expect(dialog()!.getBoundingClientRect().top).toBeCloseTo(top, 0);
  });

  it("a dialog in a dialog: the one below stays", async () => {
    render(() => (
      <Example>
        <button id="inside">Inside</button>
        <DialogTrigger>
          <Button id="second">Second</Button>
          <ModalOverlay motion={attachDialogMotion} data-test="overlay2" style={{ background: "rgba(0, 0, 0, 0.2)" }}>
            <Modal>
              <Dialog aria-label="Second" style={{ background: "white", width: "200px", height: "100px" }}>
                <button id="inside2">Inside</button>
              </Dialog>
            </Modal>
          </ModalOverlay>
        </DialogTrigger>
      </Example>
    ));
    press(opener());
    await untilThere();
    press($("#second")!);
    // It begins a moment after it is in the page.
    await until(() => $("[data-test=overlay2]") && !isMoving() && !document.querySelector("[data-dialog-page]"));
    expect(leftovers()).toBe("");
    escape($("#inside2")!);
    await until(() => !$("[data-test=overlay2]"));
    expect(isThere()).toBe(true);
    escape($("#inside")!);
    await until(() => !overlay());
  });

  it("a menu in a dialog lies on what opened it, and Escape closes the menu alone", async () => {
    render(() => (
      <Example>
        <MenuTrigger>
          <Button id="more">More</Button>
          <Popover data-test="popup">
            <Menu aria-label="More">
              <MenuItem id="copy">Copy</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
      </Example>
    ));
    press(opener());
    await untilThere();
    press($("#more")!);
    await until(() => $("[data-test=popup]") && !isMoving());
    const button = $("#more")!.getBoundingClientRect();
    const popup = $("[data-test=popup]")!.getBoundingClientRect();
    expect(Math.abs(popup.left - button.left)).toBeLessThan(40);
    expect(popup.top).toBeGreaterThanOrEqual(button.bottom - 1);
    expect(popup.top - button.bottom).toBeLessThan(20);
    escape($("[role=menuitem]")!);
    await until(() => !$("[data-test=popup]"));
    expect(isThere()).toBe(true);
    escape($("#more")!);
    await until(() => !overlay());
  });

  it("opened from a menu row that is gone: is there, holds focus, and closes", async () => {
    const isOpen = signal(false);
    render(() => (
      <>
        <MenuTrigger>
          <Button id="more">More</Button>
          <Popover data-test="popup">
            <Menu aria-label="More" onAction={() => isOpen.set(true)}>
              <MenuItem id="rename">Rename</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
        <Parts isOpen={isOpen} onOpenChange={(next) => isOpen.set(next)} />
      </>
    ));
    press($("#more")!);
    await until(() => $("[role=menuitem]") && !isMoving());
    press($("[role=menuitem]")!);
    await until(() => dialog());
    await untilThere();
    expect($("[data-test=popup]")).toBeNull();
    expect(leftovers()).toBe("");
    expect(dialog()!.contains(document.activeElement)).toBe(true);
    escape($("#inside")!);
    await until(() => !overlay());
    expect(page()).toBeNull();
  });

  it("survives random presses", async () => {
    render(() => <Example />);
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 25; i++) {
      if (random() < 0.5) press(opener());
      else if ($("#inside")) escape($("#inside")!);
      await settle(random() * 120);
    }
    await until(() => !isMoving());
    await settle(50);
    if (!overlay()) press(opener());
    await untilThere();
    expect(leftovers()).toBe("");
    escape($("#inside")!);
    await until(() => !overlay());
    expect(document.querySelectorAll("[data-dialog-page], [data-panel-shadow]").length).toBe(0);
  });
});

describe("a dialog that has changed something", () => {
  function List() {
    const rows = signal(["Harbour", "Field notes", "Rain gauge"]);
    const row = (name: string) => [...document.querySelectorAll<HTMLElement>("li")].find((element) => element.textContent?.startsWith(name))!;
    return (
      <ul style={{ position: "fixed", left: "20px", top: "80px", width: "300px", margin: "0", padding: "0" }}>
        <For each={rows} by={(name) => name}>
          {(name) => <li style={{ height: "44px" }}>{name()}</li>}
        </For>
        <DialogTrigger>
          <Button id="open">Open</Button>
          <Parts
            content={({ close }) => (
              <>
                <button id="inside">Inside</button>
                <button
                  id="add"
                  onClick={() => {
                    rows.set([...rows(), "New"]);
                    close({ into: () => row("New") });
                  }}
                />
                <button
                  id="delete"
                  onClick={() => {
                    close({ into: row("Field notes"), isRemoved: true });
                    rows.set(rows().filter((name) => name !== "Field notes"));
                  }}
                />
              </>
            )}
          />
        </DialogTrigger>
      </ul>
    );
  }

  it("becomes the new row, which is not seen before", async () => {
    render(() => <List />);
    press(opener());
    await untilThere();
    $("#add")!.click();
    await settle();
    const row = [...document.querySelectorAll<HTMLElement>("ul > li")].at(-1)!;
    expect(row.textContent).toBe("New");
    atStart();
    expect(opacityOf(row)).toBe(0);
    for (const animation of document.getAnimations()) animation.play();
    let last = new DOMRect();
    while (overlay()) {
      if (dialog()) last = seenOf(dialog()!);
      await new Promise(requestAnimationFrame);
    }
    const { top, height } = row.getBoundingClientRect();
    expect(Math.abs(last.top - top)).toBeLessThan(12);
    expect(Math.abs(last.height - height)).toBeLessThan(24);
    expect(opacityOf(row)).toBe(1);
    expect(row.getAttribute("style")).toBe("height: 44px;");
  });

  it("closes into the line of a row that is deleted", async () => {
    render(() => <List />);
    const line = document.querySelectorAll("li")[1]!.getBoundingClientRect();
    press(opener());
    await untilThere();
    $("#delete")!.click();
    let last = new DOMRect();
    await settle();
    while (overlay()) {
      if (dialog()) last = seenOf(dialog()!);
      await new Promise(requestAnimationFrame);
    }
    expect(Math.abs(last.top - line.top)).toBeLessThan(12);
    expect(last.height).toBeLessThan(20);
    expect(document.querySelectorAll("li").length).toBe(2);
    // The next time it goes back into its button.
    press(opener());
    await untilThere();
    escape($("#inside")!);
    await settle(60);
    expect($("[data-dialog-copy]")).toBeNull();
    await until(() => !overlay());
  });
});

describe("the height of an open dialog", () => {
  const isLong = signal(false);
  const Growing = () => (
    <Example dialogStyle="background:white;border-radius:24px;width:300px">
      <div style={{ height: "100px" }} id="inside" tabIndex={0} />
      <Show when={isLong}>{() => <p style={{ height: "40px", margin: "0" }}>No connection</p>}</Show>
      <footer style={{ height: "40px" }} />
    </Example>
  );
  afterEach(() => isLong.set(false));

  it("grows by a line, and what stands below goes along", async () => {
    render(() => <Growing />);
    press(opener());
    await untilThere();
    await wait(150);
    const before = seenOf(dialog()!);
    const footer = $("footer")!.getBoundingClientRect();
    isLong.set(true);
    await until(isMoving);
    expect(Math.abs(seenOf(dialog()!).height - before.height)).toBeLessThan(16);
    expect(Math.abs($("footer")!.getBoundingClientRect().top - footer.top)).toBeLessThan(16);
    await untilThere();
    expect(seenOf(dialog()!).height).toBe(before.height + 40);
    expect(leftovers()).toBe("");
    await wait(150);
    isLong.set(false);
    await until(isMoving);
    await untilThere();
    expect(dialog()!.getBoundingClientRect().height).toBe(before.height);
    expect(leftovers()).toBe("");
  });

  it("can be closed while it grows", async () => {
    render(() => <Growing />);
    press(opener());
    await untilThere();
    await wait(150);
    isLong.set(true);
    await until(isMoving);
    escape($("#inside")!);
    await until(() => !overlay());
    expect(document.querySelectorAll("[data-dialog-page], [data-panel-shadow]").length).toBe(0);
  });
});

/** Styles of other people: nothing of ours is known to the motion. */
const FACES: [name: string, css: string, attributes?: Record<string, string>][] = [
  ["Georgia", "[role=dialog]{font-family:Georgia,serif}"],
  ["mono 13", "[role=dialog]{font:13px/1.7 monospace}"],
  ["24 bold, spaced", "[role=dialog]{font-size:24px;font-weight:700;letter-spacing:.12em}"],
  ["padding in percent", "[role=dialog]{padding:7% 12% 9%}"],
  ["thick border", "[role=dialog]{border:11.5px solid teal}"],
  ["radius 0, square trigger", "[role=dialog],#open{border-radius:0!important}"],
  ["round, long trigger", "[role=dialog]{border-radius:90px!important}#open{border-radius:999px;width:auto;padding:14px 44px}"],
  ["four other corners", "[role=dialog]{border-radius:40px 4px 0 18%!important}"],
  ["as wide as its words", "[role=dialog]{width:max-content;height:auto;max-width:90vw}"],
  ["parts of a pixel", "[role=dialog]{width:333.37px;height:211.83px}[data-test=modal]{margin:.41px 0 0 .37px;border:1.5px solid red}"],
  ["grid", "[data-test=modal]{display:grid;grid-template-columns:40px 1fr;grid-template-rows:20px 1fr}[role=dialog]{grid-area:2/2}"],
  ["content-box, padded overlay", "[data-test=overlay]{box-sizing:content-box;padding:13px 21px}[role=dialog]{box-sizing:content-box;padding:17px}"],
  ["centred by a transform", "[data-test=modal]{position:absolute!important;left:50%;top:50%;transform:translate(-50%,-50%)}"],
  ["RTL, end", "[role=dialog]{text-align:end;padding-inline:40px 8px}", { dir: "rtl", lang: "ar" }],
  ["zoom 1.25", "html{zoom:1.25}"],
  ["zoom 0.8, padding", "html{zoom:.8}[role=dialog]{padding:33px}"],
];
const LONG = "Donaudampfschifffahrtsgesellschaftskapitänsmütze and a few more words that need another line";
/** Where everything in the dialog is drawn, in pixels of the window. */
const pictureOf = () => {
  const range = document.createRange();
  return [dialog()!, ...dialog()!.querySelectorAll("*")].flatMap((element) => {
    range.selectNodeContents(element);
    return [element.getBoundingClientRect(), ...range.getClientRects()].flatMap(({ left, top, width, height }) => [left, top, width, height]);
  });
};
const farthest = (a: number[], b: number[]) => (a.length === b.length ? Math.max(...a.map((value, i) => Math.abs(value - b[i]!))) : Infinity);

describe("whatever it looks like", () => {
  it.each(FACES)("%s: first and last moment are the picture at rest", async (_, css, attributes = {}) => {
    const sheet = document.createElement("style");
    // Without the styles the test writes itself where the case has its own.
    sheet.textContent = css.replace(/([^;{}!]+:[^;{}!]+)(?=[;}])/g, "$1!important");
    document.head.append(sheet);
    for (const [name, value] of Object.entries(attributes)) document.documentElement.setAttribute(name, value);
    try {
      render(() => (
        <Example>
          <h2 style={{ margin: "0" }}>{LONG}</h2>
          <p>{LONG}</p>
          <div style={{ display: "contents" }}>
            <button id="inside">Inside</button>
          </div>
        </Example>
      ));
      const trigger = opener().getBoundingClientRect();
      press(opener());
      await settle();
      expect(overlay()!.dataset.motion).toBe("true");
      atStart();
      const first = seenOf(dialog()!);
      // Lies on what was pressed, whatever size that is.
      expect(Math.abs(first.left - trigger.left)).toBeLessThan(2);
      expect(Math.abs(first.top - trigger.top)).toBeLessThan(2);
      expect(first.width).toBeLessThan(trigger.width + 2);
      expect(first.height).toBeLessThan(trigger.height + 2);
      expect(opacityOf($("#inside")!)).toBe(0);
      const dimmed = page()!.getBoundingClientRect();
      const whole = overlay()!.getBoundingClientRect();
      expect(farthest([dimmed.left, dimmed.top, dimmed.width, dimmed.height], [whole.left, whole.top, whole.width, whole.height])).toBeLessThan(0.05);
      // The last moment.
      for (const animation of document.getAnimations()) animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.01;
      const last = pictureOf();
      for (const animation of document.getAnimations()) animation.play();
      await untilThere();
      expect(leftovers()).toBe("");
      const rest = pictureOf();
      expect(farthest(last, rest)).toBeLessThan(0.1);
      escape($("#inside")!);
      await settle();
      atStart();
      expect(farthest(pictureOf(), rest)).toBeLessThan(0.1);
      for (const animation of document.getAnimations()) animation.play();
      await until(() => !overlay());
    } finally {
      sheet.remove();
      for (const name of Object.keys(attributes)) document.documentElement.removeAttribute(name);
    }
  });

  it.each(["rotate:4deg", "scale:1.1", "zoom:1.2"])("a dialog that is turned itself is left to CSS (%s)", async (css) => {
    render(() => <Example dialogStyle={`background:white;width:300px;height:200px;${css}`} />);
    press(opener());
    await untilThere();
    expect(overlay()!.dataset.motion).toBeUndefined();
    expect(page()).toBeNull();
    escape($("#inside")!);
    await until(() => !overlay());
  });
});
