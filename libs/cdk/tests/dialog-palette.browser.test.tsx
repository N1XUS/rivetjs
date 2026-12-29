// A dialog with a search field and rows (ui `Command`): how it opens with a key and by a press (`DialogMotionOptions`), and rows that move
// under typing (`beforeRowsChange` of `Menu`) together with the edges of the dialog.
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { userEvent } from "@testing-library/user-event";
import { Autocomplete } from "../autocomplete/index.tsx";
import { Button } from "../button/index.tsx";
import { Dialog, DialogTrigger } from "../dialog/index.tsx";
import { Input } from "../input/index.tsx";
import { attachListMotion, type ListMotionController, type RowsChange } from "../list-motion/index.ts";
import { Menu, MenuItem, MenuSection } from "../menu/index.tsx";
import { attachDialogMotion, type DialogMotion } from "../modal/motion.ts";
import { Modal, ModalOverlay } from "../modal/index.tsx";
import { SearchField } from "../search-field/index.tsx";
import { parkMouse } from "./park-mouse.ts";

afterAll(parkMouse);

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise(requestAnimationFrame);
const until = async (condition: () => unknown, ms = 3000) => {
  const end = performance.now() + ms;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(5);
  }
};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector);
const overlay = () => $("[data-test=overlay]");
const dialog = () => $("[role=dialog]")!;
const rows = () => [...document.querySelectorAll<HTMLElement>("[role=menuitem][data-key]")].filter((row) => !row.closest("[data-list-leaving]"));
const isMoving = () => document.getAnimations().length > 0;
const untilThere = async () => {
  await until(() => overlay() && overlay()!.dataset.entering === undefined && !isMoving());
  await frame();
};

let isQuick = false;
let changes: RowsChange[] = [];
const move: DialogMotion = (parts, source) => attachDialogMotion(parts, source, { opening: 26, closing: 36, isQuick: () => isQuick });
const NAMES = ["Calendar", "Search emoji", "Calculator", "Profile", "Billing", "Settings"];
const Palette = () => {
  let motion: ListMotionController | undefined;
  return (
    <DialogTrigger>
      <Button id="open">Open</Button>
      <ModalOverlay
        motion={move}
        isDismissable
        data-test="overlay"
        style={{ position: "fixed", inset: "0", display: "flex", justifyContent: "center", paddingTop: "80px", background: "rgb(0 0 0 / 0.4)" }}
      >
        <Modal>
          <Dialog aria-label="Commands" style={{ background: "white", borderRadius: "24px", width: "360px", overflow: "hidden" }}>
            <Autocomplete filter={(text: string, typed: string) => text.toLowerCase().includes(typed.toLowerCase())}>
              <SearchField aria-label="Search" autoFocus>
                <Input id="field" />
              </SearchField>
              <Menu
                aria-label="Commands"
                beforeRowsChange={(change: RowsChange) => {
                  changes.push(change);
                  (motion ??= attachListMotion({ frame: dialog() })).before(change);
                }}
              >
                <MenuSection aria-label="All">
                  {NAMES.map((name) => (
                    <MenuItem id={name} style={{ height: "36px" }}>
                      {name}
                    </MenuItem>
                  ))}
                </MenuSection>
              </Menu>
              <footer style={{ height: "30px" }}>Enter runs</footer>
            </Autocomplete>
          </Dialog>
        </Modal>
      </ModalOverlay>
    </DialogTrigger>
  );
};

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
  isQuick = false;
  changes = [];
});

describe("opened with a key", () => {
  it("fades in 90 ms and nothing travels, both ways", async () => {
    isQuick = true;
    render(() => <Palette />);
    $("#open")!.click();
    await until(() => overlay() && isMoving());
    const all = document.getAnimations();
    expect(all).toHaveLength(1);
    expect((all[0]!.effect as KeyframeEffect).target).toBe(overlay());
    expect(all[0]!.effect!.getTiming().duration).toBe(90);
    expect(Object.keys((all[0]!.effect as KeyframeEffect).getKeyframes()[0]!)).not.toContain("transform");
    const { top } = dialog().getBoundingClientRect();
    await untilThere();
    expect(dialog().getBoundingClientRect().top).toBe(top);
    expect(overlay()!.style.opacity).toBe("");
    // The way it was opened counts, not what it is closed with.
    isQuick = false;
    const start = performance.now();
    dialog().dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await until(() => !overlay());
    expect(performance.now() - start).toBeLessThan(180);
  });

  it("the field has the focus before anybody can type", async () => {
    isQuick = true;
    render(() => <Palette />);
    $("#open")!.click();
    await flush();
    await until(() => document.activeElement?.id === "field", 100);
  });
});

it("opened by a press it looks finished after 230 ms", async () => {
  render(() => <Palette />);
  $("#open")!.click();
  await until(() => $("[data-dialog-page]") && isMoving());
  const light = (ms: number) => {
    for (const animation of document.getAnimations()) (animation.pause(), (animation.currentTime = ms));
    return Number(getComputedStyle($("[data-dialog-page]")!).opacity);
  };
  expect(light(100)).toBeLessThan(0.8);
  expect(light(230)).toBeGreaterThan(0.97);
});

it("Escape empties the field first, the next one closes", async () => {
  render(() => <Palette />);
  $("#open")!.click();
  await untilThere();
  const field = $<HTMLInputElement>("#field")!;
  await userEvent.type(field, "cal");
  expect(rows()).toHaveLength(2);
  await userEvent.keyboard("{Escape}");
  await wait(60);
  expect(field.value).toBe("");
  expect(overlay()!.dataset.exiting).toBe(undefined);
  expect(rows()).toHaveLength(NAMES.length);
  await userEvent.keyboard("{Escape}");
  await until(() => !overlay());
});

describe("typing", () => {
  const open = async () => {
    render(() => <Palette />);
    $("#open")!.click();
    // It begins a moment after it is in the page.
    await until(isMoving);
    await untilThere();
    await until(() => document.activeElement?.id === "field");
    return userEvent.setup({ delay: null });
  };

  it("asks for the places while all rows still stand there, and the ones that stay are the same rows", async () => {
    const user = await open();
    const settings = rows().find((row) => row.dataset.key === "Settings")!;
    const { top } = settings.getBoundingClientRect();
    await user.keyboard("s");
    expect(changes.length).toBeGreaterThan(0);
    expect(rows().map((row) => row.dataset.key)).toEqual(["Search emoji", "Settings"]);
    expect(rows()[1]).toBe(settings);
    // It has not jumped: it begins where it was.
    for (const animation of document.getAnimations()) (animation.pause(), (animation.currentTime = 0));
    expect(settings.getBoundingClientRect().top).toBeCloseTo(top, 0);
    for (const animation of document.getAnimations()) animation.play();
    await until(() => !isMoving());
    expect(document.querySelector("[data-list-leaving], [data-list-ground]")).toBeNull();
  });

  it("the edge of the dialog goes with the rows: one motion, not two", async () => {
    const user = await open();
    const { height } = dialog().getBoundingClientRect();
    await user.keyboard("bill");
    await wait(80);
    // The dialog's own change of height would take it out of the layout and put a layer for its shadow there.
    expect($("[data-panel-shadow]")).toBeNull();
    expect(dialog().style.position).not.toBe("absolute");
    await until(() => !isMoving());
    await wait(60);
    expect(isMoving()).toBe(false);
    expect(dialog().getBoundingClientRect().height).toBeCloseTo(height - 5 * 36, 0);
  });

  it("the first hit is marked at once and no key is lost", async () => {
    const user = await open();
    await user.keyboard("set");
    expect($<HTMLInputElement>("#field")!.value).toBe("set");
    await until(() => rows()[0]?.dataset.focused === "true", 100);
    expect(rows()[0]!.dataset.key).toBe("Settings");
    await user.keyboard("{Backspace}{Backspace}{Backspace}");
    await until(() => !isMoving());
    expect(rows().map((row) => row.dataset.key)).toEqual(NAMES);
  });
});
