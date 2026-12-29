import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { TypingPresence } from "@rivetjs/ui/typing-presence";

import mia from "../../../_assets/avatar-person-1.jpg";
import noor from "../../../_assets/avatar-person-3.jpg";

export const head = { title: "TypingPresence: Usage" };

// #region demo
type Friend = "Mia" | "Noor";
/** A message is in the list from the moment somebody types. Its text comes later, into the same row. */
type Message = { id: number; from: Friend | "me"; text: string; isTyping?: boolean };

const FACES = { Mia: mia, Noor: noor };
const LINES = {
  Mia: ["We found a place by the water. Four beds, one very loud frog.", "Bring the big pan!", "And a coat. It gets cold after nine."],
  Noor: ["I can drive. Leaving at six, back seat is free.", "Frog is fine with me.", "Who has the keys?"],
};

export function Trip() {
  const messages = signal<Message[]>([{ id: 1, from: "me", text: "Any luck with the house?" }]);
  const typing = (from: Friend) => messages().find((each) => each.from === from && each.isTyping);
  /** Mia after Noor begins a group of her own. */
  const isFirst = (message: Message) => messages()[messages().findIndex((each) => each.id === message.id) - 1]?.from !== message.from;
  const change = (id: number, next: Partial<Message>) => messages.set(messages().map((each) => (each.id === id ? { ...each, ...next } : each)));
  const press = (from: Friend) => {
    const open = typing(from);
    if (!open) return messages.set([...messages(), { id: messages().at(-1)!.id + 1, from, text: "", isTyping: true }]);
    const said = messages().filter((each) => each.from === from).length - 1;
    change(open.id, { isTyping: false, text: LINES[from][said % 3]! });
  };
  return (
    <div class="flex h-[calc(100dvh-2rem)] w-full max-w-md flex-col gap-4">
      <ChatConversation class="min-h-0 flex-1" aria-label="Weekend at the lake">
        <ChatConversation.Content isGrouped>
          <For each={messages()} by={(message) => message.id}>
            {(message) => {
              const from = message().from;
              return from === "me" ? (
                <ChatMessage.User>
                  <ChatMessage.Bubble class="bg-accent text-accent-foreground">{message().text}</ChatMessage.Bubble>
                </ChatMessage.User>
              ) : (
                <ChatMessage.Assistant id={`m${message().id}`} isGroupStart={isFirst(message())}>
                  <ChatMessage.Avatar src={FACES[from]} alt={from} />
                  <ChatMessage.Body>
                    <TypingPresence
                      name={from}
                      isTyping={message().isTyping}
                      onLeft={() => messages.set(messages().filter((each) => each.id !== message().id))}
                    >
                      {message().text}
                    </TypingPresence>
                  </ChatMessage.Body>
                </ChatMessage.Assistant>
              );
            }}
          </For>
        </ChatConversation.Content>
      </ChatConversation>
      <div class="flex gap-2">
        <Button id="mia" variant="tertiary" onPress={() => press("Mia")}>
          {typing("Mia") ? "Mia sends" : "Mia types"}
        </Button>
        <Button id="noor" variant="tertiary" onPress={() => press("Noor")}>
          {typing("Noor") ? "Noor sends" : "Noor types"}
        </Button>
        <Button
          id="stop"
          variant="ghost"
          isDisabled={!messages().some((each) => each.isTyping)}
          onPress={() => change(messages().findLast((each) => each.isTyping)!.id, { isTyping: false })}
        >
          Stop
        </Button>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh justify-center p-4">
      <Trip />
    </div>
  );
}
