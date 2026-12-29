// DOM suite: `TypingPresence` hands the row and the avatar of the app to the controller; by default those of a ChatMessage.
// Motion and rows: libs/cdk/tests/typing-presence.browser.test.tsx.
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

vi.mock("@rivetjs/cdk/typing-presence", { spy: true });

installOverlayDom();
const { render } = await import("@rivetjs/runtime/testing");
const attached = vi.mocked((await import("@rivetjs/cdk/typing-presence")).attachTypingPresence);
const { TypingPresence } = await import("../src/components/typing-presence/index.ts");
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

test("typing presence: row and avatar of the app, else the ones of the message around it", async () => {
  const r = render(() => (
    <ul>
      <li id="row">
        <i id="avatar" />
        <TypingPresence name="Mia" row={() => document.getElementById("row")} avatar={() => document.getElementById("avatar")}>
          Hi
        </TypingPresence>
      </li>
      <li data-slot="chat-message">
        <i data-slot="chat-message-avatar" />
        <TypingPresence>Hi</TypingPresence>
      </li>
    </ul>
  ));
  await settle();
  const [own, message] = attached.mock.calls.map(([, options]) => options!);
  assert.equal(own!.row!()?.id, "row");
  assert.equal(own!.avatar!()?.id, "avatar");
  assert.equal(message!.row!()?.dataset.slot, "chat-message");
  assert.equal(message!.avatar!()?.dataset.slot, "chat-message-avatar");
  r.unmount();
});
