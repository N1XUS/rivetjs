import { isSubmitKey } from "@rivetjs/cdk/chat";
import { flyMessage } from "@rivetjs/cdk/chat/message-flight";
import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";

export const head = { title: "Message flight" };

// #region demo
export default function MessageFlight() {
  const messages = signal(["Where do we meet?", "At the pier, by the blue boat"]);

  return (
    <div class="demo">
      <div class="log" data-chat-viewport role="log" aria-label="Messages" tabIndex={0}>
        <ul id="messages">
          <For each={messages()} by={(_, index) => index}>
            {(message) => (
              <li data-role="user">
                <p>{message()}</p>
              </li>
            )}
          </For>
        </ul>
      </div>
      <textarea
        id="message"
        aria-label="Message"
        placeholder="Write and press Enter"
        rows={1}
        onKeyDown={(event) => {
          const field = event.currentTarget;
          if (!isSubmitKey(event) || !field.value.trim()) return;
          event.preventDefault();
          flyMessage(field, { bubble: "p" });
          messages.set([...messages(), field.value.trim()]);
          field.value = "";
        }}
      />
    </div>
  );
}
// #endregion
