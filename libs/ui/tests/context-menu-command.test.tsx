// DOM-target suite (Rivet additions, feature sets inspired by HeroUI Pro's public docs, independent implementations):
// ContextMenu (right click on the trigger opens the menu with the dropdown surface, an action closes it and reports the key,
// isDisabled = no custom menu), Command (a Button opens the palette, the search field filters case- and accent-insensitively
// including `textValue` search terms, empty state, sizes / backdrop variants, Enter runs the focused command).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { ContextMenu } = await import("../src/components/context-menu/index.ts");
const { Command } = await import("../src/components/command/index.ts");
const { Button } = await import("../src/components/button/index.ts");
const { signal } = await import("@rivetjs/reactivity");
const { isFocusVisible, setInteractionModality } = await import("@rivetjs/cdk/interactions/focus-visible");

const flush = () => new Promise((r) => setTimeout(r, 20));
const W = window as unknown as {
  PointerEvent: typeof PointerEvent;
  MouseEvent: typeof MouseEvent;
  KeyboardEvent: typeof KeyboardEvent;
  InputEvent: typeof InputEvent;
};
function press(el: Element) {
  const o = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", o));
  el.dispatchEvent(new W.PointerEvent("pointerup", o));
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
}
const key = (el: Element, k: string) => {
  el.dispatchEvent(new W.KeyboardEvent("keydown", { key: k, bubbles: true, cancelable: true }));
  el.dispatchEvent(new W.KeyboardEvent("keyup", { key: k, bubbles: true, cancelable: true }));
};
function type(input: HTMLInputElement, value: string) {
  input.value = value;
  input.dispatchEvent(new W.InputEvent("input", { bubbles: true }));
}
const items = () => [...document.querySelectorAll("[role^=menuitem]")] as HTMLElement[];
const cleanup = (r: { unmount?: () => void; dispose?: () => void }) => (r.unmount ?? r.dispose)?.();

test("context menu: a submenu's menu sits in its own .Popover (one popover per level, no inner dropdown popover)", async () => {
  const r = render(() => (
    <ContextMenu>
      <ContextMenu.Trigger id="sub-area">Right click here</ContextMenu.Trigger>
      <ContextMenu.Popover>
        <ContextMenu.Menu aria-label="Actions">
          <ContextMenu.Item id="copy">Copy</ContextMenu.Item>
          <ContextMenu.SubmenuTrigger>
            <ContextMenu.Item id="share" textValue="Share">
              Share
              <ContextMenu.SubmenuIndicator />
            </ContextMenu.Item>
            <ContextMenu.Popover>
              <ContextMenu.Menu aria-label="Share">
                <ContextMenu.Item id="email">Email</ContextMenu.Item>
              </ContextMenu.Menu>
            </ContextMenu.Popover>
          </ContextMenu.SubmenuTrigger>
        </ContextMenu.Menu>
      </ContextMenu.Popover>
    </ContextMenu>
  ));
  const area = document.getElementById("sub-area")!;
  area.dispatchEvent(new W.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 40, clientY: 30 }));
  await flush();
  const share = document.querySelector("[data-key=share]") as HTMLElement;
  share.focus();
  key(share, "ArrowRight");
  await flush();
  const sub = document.querySelector("[role=menu][aria-label=Share]") as HTMLElement;
  assert.ok(sub, "submenu open");
  // Before the fix the submenu's .Menu opened a second (dropdown) popover inside the .Popover: it had no trigger, never positioned.
  assert.equal(document.querySelectorAll("[data-slot=dropdown-popover]").length, 0);
  assert.equal(sub.parentElement!.getAttribute("data-slot"), "context-menu-popover");
  assert.equal(sub.parentElement!.getAttribute("data-trigger"), "SubmenuTrigger");
  cleanup(r as never);
});

test("context menu: right click opens at the pointer, action closes + reports the key", async () => {
  const actions: unknown[] = [];
  const r = render(() => (
    <ContextMenu>
      <ContextMenu.Trigger id="area">Right click here</ContextMenu.Trigger>
      <ContextMenu.Popover>
        <ContextMenu.Menu onAction={(k) => actions.push(k)}>
          <ContextMenu.Item id="copy">Copy</ContextMenu.Item>
          <ContextMenu.Separator />
          <ContextMenu.Item id="paste">Paste</ContextMenu.Item>
        </ContextMenu.Menu>
      </ContextMenu.Popover>
    </ContextMenu>
  ));
  const area = document.getElementById("area")!;
  assert.equal(area.getAttribute("data-slot"), "context-menu-trigger");
  assert.match(area.className, /context-menu__trigger/);
  assert.equal(document.querySelector("[role=menu]"), null);
  area.dispatchEvent(new W.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 40, clientY: 30 }));
  await flush();
  const menu = document.querySelector("[role=menu]") as HTMLElement;
  assert.ok(menu, "menu open");
  assert.match(menu.className, /dropdown__menu context-menu__menu/);
  assert.match((document.querySelector("[data-slot=context-menu-popover]") as HTMLElement).className, /dropdown__popover context-menu__popover/);
  assert.equal(items().length, 2);
  assert.ok(document.querySelector(".context-menu__separator"));
  press(items()[1]!);
  await flush();
  assert.deepEqual(actions, ["paste"]);
  assert.equal(document.querySelector("[role=menu]"), null);
  cleanup(r as never);
});

test("context menu: isDisabled leaves the browser menu alone", async () => {
  const r = render(() => (
    <ContextMenu isDisabled>
      <ContextMenu.Trigger id="area2">Area</ContextMenu.Trigger>
      <ContextMenu.Popover>
        <ContextMenu.Menu>
          <ContextMenu.Item id="a">A</ContextMenu.Item>
        </ContextMenu.Menu>
      </ContextMenu.Popover>
    </ContextMenu>
  ));
  const area = document.getElementById("area2")!;
  assert.equal(area.getAttribute("data-disabled"), "true");
  const ev = new W.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2 });
  area.dispatchEvent(ev);
  await flush();
  assert.equal(ev.defaultPrevented, false);
  assert.equal(document.querySelector("[role=menu]"), null);
  cleanup(r as never);
});

const Palette = (props: {
  isOpen: ReturnType<typeof signal<boolean>>;
  onAction: (k: unknown) => void;
  size?: "sm" | "md" | "lg";
  variant?: "opaque" | "blur" | "transparent";
}) => (
  <Command isOpen={props.isOpen}>
    <Button id="open">Open</Button>
    <Command.Backdrop variant={props.variant}>
      <Command.Container size={props.size}>
        <Command.Dialog>
          <Command.Header>Head</Command.Header>
          <Command.InputGroup>
            <Command.InputGroup.Input />
            <Command.InputGroup.ClearButton />
          </Command.InputGroup>
          <Command.List onAction={props.onAction}>
            <Command.Group heading="Settings">
              <Command.Item id="settings" textValue="Settings preferences">
                Settings
              </Command.Item>
              <Command.Item id="cafe" textValue="Café">
                Café
              </Command.Item>
            </Command.Group>
            <Command.Separator />
            <Command.Item id="billing">Billing</Command.Item>
          </Command.List>
          <Command.Footer>Foot</Command.Footer>
        </Command.Dialog>
      </Command.Container>
    </Command.Backdrop>
  </Command>
);

test("command: opens from the button, parts + defaults, filters, empty state, a press runs", async () => {
  const actions: unknown[] = [];
  const open = signal(false);
  const r = render(() => <Palette isOpen={open} onAction={(k) => actions.push(k)} size="lg" variant="blur" />);
  assert.equal(document.querySelector("[role=dialog]"), null);
  press(document.getElementById("open")!);
  await flush();
  const dialog = document.querySelector("[role=dialog]") as HTMLElement;
  assert.equal(dialog.getAttribute("aria-label"), "Command palette");
  assert.match(dialog.className, /command__dialog command__dialog--lg/);
  assert.match((document.querySelector("[data-slot=command-backdrop]") as HTMLElement).className, /command__backdrop command__backdrop--blur/);
  assert.ok(document.querySelector("[data-slot=command-header]") && document.querySelector("[data-slot=command-footer]"));
  assert.ok(document.querySelector(".command__group-heading"));
  const input = document.querySelector("[data-slot=command-input]") as HTMLInputElement;
  assert.equal(input.getAttribute("placeholder"), "Search commands...");
  // Focus on open (the field, through `autoFocus`) is asserted in the browser suite (`menus-pro.test.ts`): happy-dom
  // defers both focus moves, so the dialog's own mount focus lands last here.
  assert.ok(input.hasAttribute("autofocus"));
  assert.equal(input.getAttribute("aria-label"), "Search commands");
  assert.equal(items().length, 3);
  type(input, "PREFER");
  await flush();
  assert.deepEqual(
    items().map((i) => i.getAttribute("data-key")),
    ["settings"],
  );
  type(input, "cafe");
  await flush();
  assert.deepEqual(
    items().map((i) => i.getAttribute("data-key")),
    ["cafe"],
    "accent-insensitive",
  );
  type(input, "zzz");
  await flush();
  // RAC Menu: the empty state sits in a keyless `role="menuitem"` wrapper.
  assert.deepEqual(
    items().filter((i) => i.hasAttribute("data-key")),
    [],
  );
  assert.match(document.querySelector("[data-slot=command-list]")!.textContent!, /No results/);
  type(input, "bill");
  await flush();
  // Arrow / Enter through the field's virtual focus: browser suite (`menus-pro.test.ts`).
  press(items().find((i) => i.getAttribute("data-key") === "billing")!);
  await flush();
  assert.deepEqual(actions, ["billing"]);
  // Unmounted while open: the cdk Menu with `renderEmptyState` disposes cleanly (its items' count cleanups no longer
  // re-run the empty-state Show under the disposed menu owner).
  cleanup(r as never);
  await flush();
  assert.equal(document.querySelector("[role=dialog]"), null);
});

const palette = (isAnimated?: boolean) => (
  <Command>
    <Button id="open">Open</Button>
    <Command.Backdrop isAnimated={isAnimated}>
      <Command.Container>
        <Command.Dialog>
          <Command.InputGroup>
            <Command.InputGroup.Prefix>
              <i />
            </Command.InputGroup.Prefix>
            <Command.InputGroup.Input />
          </Command.InputGroup>
          <Command.List>
            <Command.Item id="one">One</Command.Item>
          </Command.List>
        </Command.Dialog>
      </Command.Container>
    </Command.Backdrop>
  </Command>
);

test("command: opened with Enter, the field has the focus before the next frame", async () => {
  const r = render(() => palette());
  const button = document.querySelector<HTMLElement>("#open")!;
  button.focus();
  // What a browser does with Enter on a button: the click has no pointer, which looks like a screen reader.
  button.dispatchEvent(new W.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  button.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 0 }));
  let isFrame = false;
  requestAnimationFrame(() => (isFrame = true));
  for (let i = 0; i < 40 && !isFrame && document.activeElement?.localName !== "input"; i++) await Promise.resolve();
  // Not the elements themselves: a failing comparison prints the whole window.
  assert.equal(isFrame, false);
  assert.equal(document.activeElement?.getAttribute("data-slot"), "command-input");
  await flush();
  cleanup(r);
  await flush();
});

test("command: the keyboard of a phone brings no focus ring, arrow keys do", async () => {
  const media = globalThis.matchMedia;
  globalThis.matchMedia = ((query: string) => ({ matches: query === "(pointer: coarse)", addEventListener() {}, removeEventListener() {} })) as never;
  const r = render(() => palette());
  press(document.querySelector("#open")!);
  await flush();
  const input = document.querySelector<HTMLInputElement>("[data-slot=command-input]")!;
  key(input, "o");
  assert.equal(isFocusVisible(), false);
  // The list notes the key once more, then the letter comes and the first hit is marked.
  key(input, "o");
  setInteractionModality("keyboard");
  input.dispatchEvent(new W.InputEvent("beforeinput", { bubbles: true, inputType: "insertText", data: "o" }));
  assert.equal(isFocusVisible(), false);
  key(input, "ArrowDown");
  assert.equal(isFocusVisible(), true);
  // "Go" of the keyboard closes it: the key comes up on the trigger.
  input.dispatchEvent(new W.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  document.querySelector("#open")!.dispatchEvent(new W.KeyboardEvent("keyup", { key: "Enter", bubbles: true, cancelable: true }));
  assert.equal(isFocusVisible(), false);
  key(input, "Escape");
  key(input, "Escape");
  await flush();
  cleanup(r);
  globalThis.matchMedia = media;
  await flush();
});

test("command: the icon is shared with the trigger's, isAnimated={false} leaves the motion out", async () => {
  for (const isAnimated of [undefined, false]) {
    const r = render(() => palette(isAnimated));
    press(document.querySelector("#open")!);
    await flush();
    assert.equal(document.querySelector("[data-slot=command-input-group-prefix]")!.getAttribute("data-shared"), "search");
    assert.equal(document.querySelectorAll("[data-list-motion]").length, isAnimated === false ? 0 : 1);
    key(document.activeElement!, "Escape");
    await flush();
    cleanup(r);
    await flush();
  }
});

test("context menu: trigger props stay on .Trigger, nested pressables keep their own (ClearPressResponder, B4)", async () => {
  const { Checkbox } = await import("../src/components/checkbox/index.ts");
  const pressed: string[] = [];
  const r = render(() => (
    <ContextMenu>
      <ContextMenu.Trigger id="nest-area">
        <Button id="nest-button" onPress={() => pressed.push("button")}>
          Inner
        </Button>
        <Checkbox id="nest-check" aria-label="Pick">
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
          </Checkbox.Content>
        </Checkbox>
      </ContextMenu.Trigger>
      <ContextMenu.Popover>
        <ContextMenu.Menu aria-label="Actions">
          <ContextMenu.Item id="copy">Copy</ContextMenu.Item>
        </ContextMenu.Menu>
      </ContextMenu.Popover>
    </ContextMenu>
  ));
  const area = document.getElementById("nest-area")!;
  assert.equal(area.getAttribute("data-cm"), "", "the trigger carries the cold right-click marker");
  // Before the fix every pressable below the trigger took the MenuTrigger's props: `data-cm`, aria-haspopup / -expanded
  // and the trigger's own id (duplicate ids on every checkbox / button inside a table).
  for (const el of area.querySelectorAll("*")) {
    assert.equal(el.hasAttribute("data-cm"), false, el.outerHTML.slice(0, 80));
    assert.equal(el.hasAttribute("aria-haspopup"), false, el.outerHTML.slice(0, 80));
  }
  assert.equal(document.getElementById("nest-button")!.getAttribute("id"), "nest-button");
  const ids = [...document.querySelectorAll("[id]")].map((el) => el.id);
  assert.equal(new Set(ids).size, ids.length, "ids are unique: " + ids.join(","));
  press(document.getElementById("nest-button")!);
  await flush();
  assert.deepEqual(pressed, ["button"]);
  assert.equal(document.querySelector("[role=menu]"), null, "a press on a nested button does not open the menu");
  // A right click anywhere in the trigger, nested controls included, still opens the menu.
  document
    .getElementById("nest-button")!
    .dispatchEvent(new W.MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, clientX: 10, clientY: 10 }));
  await flush();
  assert.ok(document.querySelector("[role=menu]"), "menu open");
  cleanup(r as never);
});

test("command: parts of the field have names, classes of the app are added", async () => {
  const r = render(() => (
    <Command defaultOpen>
      <Button id="open">Open</Button>
      <Command.Backdrop>
        <Command.Container>
          <Command.Dialog aria-label="Go to" class="mine">
            <Command.InputGroup class="group">
              <Command.InputGroup.Input placeholder="Where to?" class="field" />
              <Command.InputGroup.ClearButton class="empty" />
              <Command.InputGroup.Suffix class="end">esc</Command.InputGroup.Suffix>
            </Command.InputGroup>
            <Command.List>
              <Command.Item id="one">One</Command.Item>
            </Command.List>
          </Command.Dialog>
        </Command.Container>
      </Command.Backdrop>
    </Command>
  ));
  await flush();
  const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  assert.equal(find("[role=dialog]").getAttribute("aria-label"), "Go to");
  assert.match(find("[role=dialog]").className, /command__dialog .*mine/);
  assert.match(find("[data-slot=command-input-group]").className, /command__input-group group/);
  assert.match(find("[data-slot=command-input]").className, /command__input field/);
  assert.equal(find("[data-slot=command-input]").getAttribute("placeholder"), "Where to?");
  assert.equal(find(".empty").getAttribute("aria-label"), "Clear search");
  assert.match(find(".empty").className, /command__input-group-clear-button/);
  assert.equal(find(".end").textContent, "esc");
  cleanup(r);
  await flush();
});

test("command: the filter of the app replaces ours", async () => {
  const r = render(() => (
    <Command defaultOpen>
      <Button id="open">Open</Button>
      <Command.Backdrop>
        <Command.Container>
          <Command.Dialog filter={(text: string, typed: string) => text.endsWith(typed)}>
            <Command.InputGroup>
              <Command.InputGroup.Input />
            </Command.InputGroup>
            <Command.List>
              <Command.Item id="one">One</Command.Item>
              <Command.Item id="two">Two</Command.Item>
            </Command.List>
          </Command.Dialog>
        </Command.Container>
      </Command.Backdrop>
    </Command>
  ));
  await flush();
  type(document.querySelector<HTMLInputElement>("[data-slot=command-input]")!, "ne");
  await flush();
  assert.deepEqual(
    items().map((item) => item.getAttribute("data-key")),
    ["one"],
  );
  cleanup(r);
  await flush();
});
