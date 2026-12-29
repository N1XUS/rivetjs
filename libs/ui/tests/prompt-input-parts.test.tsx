// PromptInput between its parts: a compact field that opens, the lock while an answer runs, the queue, and keys around tokens.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { PromptInput } = await import("../src/components/prompt-input/index.ts");
const { PromptInputTokenInput, PromptInputTokens, PromptInputTokenSuggestion, PromptInputTokenSuggestions, usePromptInputTokens } =
  await import("../src/components/prompt-input-tokens/index.ts");
type Tokens = import("../src/components/prompt-input-tokens/index.ts").PromptInputTokensState;
type Segment = import("../src/components/prompt-input-tokens/index.ts").PromptSegment;
type Status = import("../src/components/prompt-input/index.ts").PromptInputStatus;
const W = window as unknown as { KeyboardEvent: typeof KeyboardEvent; Event: typeof Event };

const flush = () => new Promise((resolve) => setTimeout(resolve, 20));
const cleanups: (() => void)[] = [];
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
});
const show = (view: () => unknown) => {
  const { container, unmount } = render(view as never);
  cleanups.push(unmount);
  const part = (slot: string) => container.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;
  return { container, part, field: container.querySelector("textarea")!, root: part("prompt-input") };
};
const type = (field: HTMLTextAreaElement, value: string, caret = value.length) => {
  field.value = value;
  field.setSelectionRange(caret, caret);
  field.dispatchEvent(new W.Event("input", { bubbles: true }));
};
const key = (field: HTMLTextAreaElement, name: string, more: KeyboardEventInit = {}) => {
  const event = new W.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...more });
  field.dispatchEvent(event);
  return event.defaultPrevented;
};

test("a compact composer opens for a new line, stays open while there is text, and closes when it is gone", () => {
  const { field, root } = show(() => (
    <PromptInput layout="compact">
      <PromptInput.TextArea />
    </PromptInput>
  ));
  const isOpen = () => root.dataset.expanded === "true";
  type(field, "one");
  assert.equal(isOpen(), false);
  type(field, "one\ntwo");
  assert.equal(isOpen(), true);
  type(field, "one");
  assert.equal(isOpen(), true);
  type(field, "");
  assert.equal(isOpen(), false);
});

test("the field is locked while an answer runs, unless the app wants to type on; Send stops the run meanwhile", async () => {
  const status = signal<Status>("ready");
  const log: string[] = [];
  const view = (lock?: boolean) =>
    show(() => (
      <PromptInput defaultValue="next" lockInputOnRun={lock} status={status} onStop={() => log.push("stop")} onSubmit={(text) => log.push(text)}>
        <PromptInput.TextArea disableAutosize />
        <PromptInput.Action aria-label="Attach" />
        <PromptInput.Send stopLabel="Halt" />
      </PromptInput>
    ));
  const [locked, open] = [view(), view(false)];
  const send = locked.part("prompt-input-send") as HTMLButtonElement;
  assert.deepEqual([locked.field.disabled, locked.field.dataset.autosize, send.getAttribute("aria-label")], [false, "false", "Send message"]);
  for (const next of ["submitted", "streaming"] as const) {
    status.set(next);
    await flush();
    assert.deepEqual([locked.field.disabled, open.field.disabled, send.disabled, send.getAttribute("aria-label")], [true, false, false, "Halt"]);
    assert.equal((locked.part("prompt-input-action") as HTMLButtonElement).disabled, false);
  }
  send.click();
  key(open.field, "Enter");
  assert.deepEqual(log, ["stop"]);
  status.set("error");
  await flush();
  key(open.field, "Enter");
  assert.deepEqual([locked.field.disabled, log], [false, ["stop", "next"]]);
  assert.equal(open.field.value, "");
});

test("a queue: usual names and pictures, and files that are only counted", () => {
  const { container, part } = show(() => (
    <PromptInput>
      <PromptInput.Queue actionsVisibility="always">
        <PromptInput.Queue.List>
          <PromptInput.Queue.Item>
            <PromptInput.Queue.Item.Handle />
            <PromptInput.Queue.Item.Icon />
            <PromptInput.Queue.Item.Body class="mine">
              <PromptInput.Queue.Item.Content>Next</PromptInput.Queue.Item.Content>
              <PromptInput.Queue.Item.AttachmentsOverflow hiddenCount={0} />
              <PromptInput.Queue.Item.AttachmentsOverflow hiddenCount={2} noun="pictures" />
            </PromptInput.Queue.Item.Body>
            <PromptInput.Queue.Item.Actions>
              <PromptInput.Queue.Item.Remove />
              <PromptInput.Queue.Item.More aria-label="More" />
            </PromptInput.Queue.Item.Actions>
          </PromptInput.Queue.Item>
        </PromptInput.Queue.List>
      </PromptInput.Queue>
    </PromptInput>
  ));
  const queue = part("prompt-input-queue");
  assert.deepEqual([queue.getAttribute("aria-label"), queue.dataset.actions], ["Queued prompts", "always"]);
  assert.equal(part("prompt-input-queue-item-body").className, "prompt-input__queue-item-body mine");
  assert.equal(part("prompt-input-queue-item-body").textContent, "Next+2 pictures");
  assert.deepEqual(
    [...container.querySelectorAll("button")].map((button) => [button.getAttribute("aria-label"), button.querySelectorAll("svg").length]),
    [
      ["Remove from queue", 1],
      ["More", 1],
    ],
  );
  assert.equal(part("prompt-input-queue-item-handle").querySelectorAll("svg").length + part("prompt-input-queue-item-icon").querySelectorAll("svg").length, 2);
});

test("tokens held by the app: Delete takes one whole, a modified key is left alone, a part of one shows as selected", async () => {
  const ana: Segment = { type: "token", text: "@ana", trigger: "@", value: "u1" };
  const value = signal<readonly Segment[]>([{ type: "text", text: "Hi " }, ana, { type: "text", text: " and you" }]);
  let tokens!: Tokens;
  const { container, field, part } = show(() => {
    tokens = usePromptInputTokens({ value });
    return (
      <PromptInput>
        <PromptInputTokens tokens={tokens}>
          <PromptInputTokenInput />
          <PromptInputTokenSuggestions placement="top start">
            <PromptInputTokenSuggestion isDisabled textValue="Ann Lee" />
            <PromptInputTokenSuggestion id="u2" token="@bob" />
          </PromptInputTokenSuggestions>
        </PromptInputTokens>
      </PromptInput>
    );
  });
  const pill = () => container.querySelector<HTMLElement>("[data-token]");
  assert.deepEqual([pill()!.dataset.token, pill()!.dataset.value, pill()!.dataset.selected], ["@", "u1", undefined]);
  field.focus();
  field.setSelectionRange(0, 5);
  field.dispatchEvent(new W.Event("select", { bubbles: true }));
  await flush();
  assert.equal(pill()!.dataset.selected, "true");
  field.setSelectionRange(3, 3);
  assert.equal(key(field, "ArrowRight", { ctrlKey: true }), false);
  assert.equal(key(field, "ArrowRight"), true);
  assert.equal(field.selectionStart, 7);
  field.setSelectionRange(3, 3);
  assert.equal(key(field, "Delete"), true);
  await flush();
  assert.deepEqual([tokens.text(), field.value, pill()], ["Hi  and you", "Hi  and you", null]);
  // Only what can be picked is highlighted, and the arrows go round.
  type(field, "@");
  await flush();
  const list = part("prompt-input-token-suggestions");
  const [ann, bob] = [...list.querySelectorAll<HTMLElement>("[role=option]")];
  assert.deepEqual([list.hidden, list.dataset.placement, ann!.id], [false, "top start", `${tokens.listId}-Ann-Lee`]);
  assert.equal(field.getAttribute("aria-activedescendant"), bob!.id);
  key(field, "ArrowUp");
  assert.equal(tokens.activeId(), bob!.id);
  ann!.click();
  assert.equal(tokens.text(), "@");
  tokens.insertToken("@bob", { value: "u2", appendSpace: false });
  await flush();
  assert.deepEqual([tokens.text(), value().length, field.value], ["@bob", 1, "@bob"]);
});
