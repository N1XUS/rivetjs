// What an app gives to a part has to reach it (happy-dom): a class made by a function, attributes beside our own, a style, a
// state that changes later.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ChatAttachment, ChatAttachmentInput } = await import("../src/components/chat-attachment/index.ts");
const { ChatListView } = await import("../src/components/chat-list-view/index.ts");
const { ChatConversation } = await import("../src/components/chat-conversation/index.ts");
const { ChatMessageActions } = await import("../src/components/chat-message-actions/index.ts");
const { CloseButton } = await import("../src/components/close-button/index.ts");
const { CodeBlock } = await import("../src/components/code-block/index.ts");
const { ColorSwatchPicker } = await import("../src/components/color-swatch-picker/index.ts");
const { DropZone } = await import("../src/components/drop-zone/index.ts");
const { Fieldset } = await import("../src/components/fieldset/index.ts");
const { Input } = await import("../src/components/input/index.ts");
const { InputGroup } = await import("../src/components/input-group/index.ts");
const { ItemCard } = await import("../src/components/item-card/index.ts");
const { ItemCardGroup } = await import("../src/components/item-card-group/index.ts");
const { PromptInput } = await import("../src/components/prompt-input/index.ts");
const { Separator } = await import("../src/components/separator/index.ts");

const flush = () => new Promise((r) => setTimeout(r, 20));
const slot = (root: ParentNode, name: string) => root.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;

/** The class of an app that depends on the state of the button. */
const byState = (values: unknown) => (typeof values === "object" ? "mine" : "wrong");

const BUTTONS: [string, () => unknown][] = [
  ["chat-attachment-input-trigger", () => <ChatAttachmentInput.Trigger class={byState as never} />],
  ["chat-attachment-remove", () => <ChatAttachment.Remove class={byState as never} />],
  ["chat-conversation-scroll-button", () => <ChatConversation.ScrollButton class={byState as never} />],
  ["chat-message-action", () => <ChatMessageActions.Action class={byState as never}>x</ChatMessageActions.Action>],
  ["code-block-copy-button", () => <CodeBlock.CopyButton code="x" class={byState as never} />],
  ["drop-zone-trigger", () => <DropZone.Trigger class={byState as never}>x</DropZone.Trigger>],
  ["drop-zone-file-retry-trigger", () => <DropZone.FileRetryTrigger class={byState as never} />],
  ["drop-zone-file-remove-trigger", () => <DropZone.FileRemoveTrigger class={byState as never} />],
  ["prompt-input-send", () => <PromptInput.Send class={byState as never} />],
  ["prompt-input-action", () => <PromptInput.Action class={byState as never}>x</PromptInput.Action>],
];

for (const [name, draw] of BUTTONS) {
  test(`${name}: a class given as a function reaches the button, beside ours`, () => {
    const part = name.startsWith("prompt") ? render(() => <PromptInput>{draw() as never}</PromptInput>) : render(draw as never);
    const classes = slot(part.container, name).className;
    assert.match(classes, /(^| )mine( |$)/);
    assert.match(classes, /__/, "our own class stays");
    part.unmount();
  });
}

test("separator with text: keeps the attributes of the app", () => {
  const part = render(() => (
    <Separator data-testid="line" aria-label="Or">
      or
    </Separator>
  ));
  const line = slot(part.container, "separator-label");
  assert.equal(line.dataset.testid, "line");
  assert.equal(line.getAttribute("aria-label"), "Or");
  part.unmount();
});

test("item card group: a style of the app stays beside the number of columns", () => {
  const part = render(() => (
    <ItemCardGroup layout="grid" columns={3} style={{ color: "red" }}>
      x
    </ItemCardGroup>
  ));
  const group = slot(part.container, "item-card-group");
  assert.equal(group.style.getPropertyValue("--item-card-group-columns"), "3");
  assert.equal(group.style.color, "red");
  part.unmount();
});

test("input group: a click beside a text area puts the cursor into it, a key press on a button leaves the focus there", async () => {
  const part = render(() => (
    <InputGroup>
      <InputGroup.Prefix>note</InputGroup.Prefix>
      <InputGroup.TextArea aria-label="Note" />
      <InputGroup.Suffix>
        <button type="button">clear</button>
      </InputGroup.Suffix>
    </InputGroup>
  ));
  const area = part.container.querySelector("textarea")!;
  slot(part.container, "input-group-prefix").dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
  assert.equal(document.activeElement, area);
  const clear = part.container.querySelector("button")!;
  clear.focus();
  clear.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 0 }));
  assert.equal(document.activeElement, clear);
  part.unmount();
});

test("fieldset: switching it off and on keeps the fields and what is typed in them", async () => {
  const disabled = signal(false);
  const part = render(() => (
    <Fieldset disabled={disabled()}>
      <Input aria-label="Name" />
      <CloseButton onPress={() => {}} />
    </Fieldset>
  ));
  const input = part.container.querySelector("input")!;
  input.value = "Ada";
  disabled.set(true);
  await flush();
  assert.equal(part.container.querySelector("input"), input);
  assert.equal(input.value, "Ada");
  assert.equal(part.container.querySelector("button")!.disabled, true, "buttons know that they are off");
  disabled.set(false);
  await flush();
  assert.equal(part.container.querySelector("input"), input);
  assert.equal(part.container.querySelector("button")!.disabled, false);
  part.unmount();
});

test("chat list: the open conversation follows a plain expression, for a button and a link", async () => {
  const open = signal("a");
  const list = render(() => (
    <ChatListView aria-label="Chats">
      <ChatListView.Item isCurrent={open() === "a"}>A</ChatListView.Item>
      <ChatListView.Item href="/b" isCurrent={open() === "b"}>
        B
      </ChatListView.Item>
    </ChatListView>
  ));
  const states = () =>
    [...list.container.querySelectorAll('[data-slot="chat-list-view-item"]')].map((row) => [
      row.getAttribute("aria-current"),
      row.getAttribute("data-current"),
    ]);
  assert.deepEqual(states(), [
    ["true", "true"],
    [null, null],
  ]);
  open.set("b");
  await flush();
  assert.deepEqual(states(), [
    [null, null],
    ["page", "true"],
  ]);
  list.unmount();
});

test("item card drawn as an element of the app: the current mark follows", async () => {
  const isOpen = signal(false);
  const card = render(() => (
    <ItemCard isCurrent={isOpen()} render={(props) => <section {...props} />}>
      Card
    </ItemCard>
  ));
  const section = card.container.querySelector("section")!;
  assert.equal(section.textContent, "Card");
  assert.equal(section.getAttribute("aria-current"), null);
  isOpen.set(true);
  await flush();
  assert.equal(section.getAttribute("aria-current"), "true");
  assert.equal(section.getAttribute("data-current"), "true");
  assert.equal(card.container.querySelector("section"), section, "the element stays");
  card.unmount();
});

test("colour swatch: the style of the app stays beside our colour, also as a function", () => {
  const picker = render(() => (
    <ColorSwatchPicker aria-label="Colour">
      <ColorSwatchPicker.Item color="#f00" style={{ "margin-top": "3px" }} />
      <ColorSwatchPicker.Item color="#00f" style={() => ({ "margin-top": "5px" })} />
    </ColorSwatchPicker>
  ));
  const items = [...picker.container.querySelectorAll<HTMLElement>('[data-slot="color-swatch-picker-item"]')];
  assert.deepEqual(
    items.map((item) => item.style.marginTop),
    ["3px", "5px"],
  );
  assert.ok(items.every((item) => item.style.getPropertyValue("--color-swatch-current")));
  picker.unmount();
});
