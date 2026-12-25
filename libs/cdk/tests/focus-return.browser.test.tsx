// Where focus goes when a dialog closes that was opened from a row of a menu: the menu is gone by then, so back to its button.
import { afterEach, describe, expect, it } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { userEvent } from "@testing-library/user-event";
import { Button } from "../button/index.tsx";
import { Dialog } from "../dialog/index.tsx";
import { Menu, MenuItem, MenuTrigger } from "../menu/index.tsx";
import { Modal, ModalOverlay } from "../modal/index.tsx";
import { attachPanelMotion } from "../panel-motion/index.ts";
import { Popover } from "../popover/index.tsx";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 2000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(10);
  }
};
const dialog = () => document.querySelector("[role=dialog] input");

afterEach(async () => {
  cleanup();
  await flush();
});

describe.each([
  ["a menu that moves", attachPanelMotion],
  ["a plain menu", undefined],
] as const)("%s", (_name, motion) => {
  it.each(["keyboard", "mouse"] as const)("focus is back on the button after a dialog, by %s", async (way) => {
    const user = userEvent.setup();
    const isOpen = signal(false);
    render(() => (
      <>
        <MenuTrigger>
          <Button>More</Button>
          <Popover motion={motion}>
            <Menu aria-label="File" onAction={() => isOpen.set(true)}>
              <MenuItem id="rename">Rename</MenuItem>
            </Menu>
          </Popover>
        </MenuTrigger>
        <ModalOverlay isOpen={isOpen} onOpenChange={(open) => isOpen.set(open)}>
          <Modal>
            <Dialog aria-label="Rename">
              <input aria-label="Name" />
            </Dialog>
          </Modal>
        </ModalOverlay>
      </>
    ));
    const button = document.querySelector<HTMLElement>("button")!;
    const row = () => document.querySelector<HTMLElement>("[role=menuitem]");
    if (way === "keyboard") {
      button.focus();
      await user.keyboard("{Enter}");
      await until(() => row() && row() === document.activeElement);
      await user.keyboard("{Enter}");
    } else {
      await user.click(button);
      await until(row);
      await user.click(row()!);
    }
    await until(() => dialog() && !row());
    await wait(50);
    expect(document.activeElement?.closest("[role=dialog]"), "focus is in the dialog").not.toBeNull();
    await user.keyboard("{Escape}");
    await until(() => !dialog());
    await wait(50);
    expect(document.activeElement).toBe(button);
  });
});
