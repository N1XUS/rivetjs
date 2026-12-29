import { signal } from "@rivetjs/reactivity";
import { For, Show } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { flyMessage, makeRoom } from "@rivetjs/ui/message-flight";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

import mia from "../../../_assets/avatar-person-1.jpg";

export const head = { title: "ChatConversation: Groups" };

// #region demo
interface Message {
  id: number;
  isMine?: boolean;
  text: string;
  /** Minutes since midnight. */
  at: number;
  reaction?: string | null;
}

const START: Message[] = [
  { id: 1, text: "Film starts at eight", at: 1080 },
  { id: 2, text: "I am still at work, sorry", at: 1080 },
  { id: 3, isMine: true, text: "No stress", at: 1084 },
  { id: 4, isMine: true, text: "I can wait at the tram stop", at: 1084 },
  { id: 5, isMine: true, text: "There is a bakery", at: 1084, reaction: "heart" },
  { id: 6, isMine: true, text: "They still have the almond ones", at: 1084 },
];
const ANSWERS = ["On the tram now", "Two stops, then I run", "Save me the seat by the window, please"];
const clock = (at: number) => `${Math.floor(at / 60)}:${String(at % 60).padStart(2, "0")}`;

export function Evening() {
  const messages = signal(START);
  const now = signal(1084);
  const isRead = signal(false);
  const add = (text: string, isMine: boolean) => messages.set([...messages(), { id: messages().length + 1, isMine, text, at: now() }]);
  const send = (text: string) => {
    isRead.set(false);
    add(text, true);
  };
  const answer = (from: Element) => {
    makeRoom(from);
    isRead.set(true);
    add(ANSWERS[messages().filter((each) => !each.isMine).length % ANSWERS.length]!, false);
  };
  const react = (id: number, reaction: string | null) => messages.set(messages().map((each) => (each.id === id ? { ...each, reaction } : each)));
  /** Five minutes of silence, and the time is written between two messages. */
  const isLater = (id: number) => id > 1 && messages()[id - 1]!.at - messages()[id - 2]!.at >= 5;
  const lastOwn = () => messages().findLast((each) => each.isMine)?.id;

  const bubble = (message: () => Message) => (
    <SwipeReply isOwn={message().isMine} reaction={message().reaction ?? null} onReactionChange={(reaction) => react(message().id, reaction)}>
      <ChatMessage.Bubble class={message().isMine ? "bg-accent text-accent-foreground" : undefined}>{message().text}</ChatMessage.Bubble>
    </SwipeReply>
  );

  return (
    <div class="flex h-dvh w-full max-w-md flex-col gap-3 pb-4">
      <ChatConversation class="min-h-0 flex-1 overflow-x-hidden" aria-label="Mia">
        <ChatConversation.Content isGrouped>
          <For each={messages()} by={(message) => message.id}>
            {(message) => (
              <>
                <Show when={isLater(message().id)}>
                  <ChatConversation.Time>{clock(message().at)}</ChatConversation.Time>
                </Show>
                <Show
                  when={message().isMine}
                  fallback={
                    <ChatMessage.Assistant id={`m${message().id}`}>
                      <ChatMessage.Avatar src={mia} alt="Mia" />
                      <ChatMessage.Body>{bubble(message)}</ChatMessage.Body>
                    </ChatMessage.Assistant>
                  }
                >
                  <ChatMessage.User id={`m${message().id}`}>
                    {bubble(message)}
                    <Show when={message().id === lastOwn()}>
                      <ChatMessage.Meta>
                        {isRead() ? "Read" : "Sent"} at {clock(message().at)}
                      </ChatMessage.Meta>
                    </Show>
                  </ChatMessage.User>
                </Show>
              </>
            )}
          </For>
        </ChatConversation.Content>
      </ChatConversation>
      <div class="flex gap-2 px-4">
        <Button id="answer" variant="tertiary" onPress={(event) => answer(event.target)}>
          Mia answers
        </Button>
        <Button id="later" variant="tertiary" onPress={() => now.set(now() + 20)}>
          20 minutes later
        </Button>
      </div>
      <PromptInput class="px-4" layout="compact" flight={flyMessage} onSubmit={send}>
        <PromptInput.Shell>
          <PromptInput.Content>
            <PromptInput.TextArea id="text" placeholder="Message" />
          </PromptInput.Content>
          <PromptInput.Toolbar>
            <PromptInput.ToolbarEnd>
              <PromptInput.Send id="send" />
            </PromptInput.ToolbarEnd>
          </PromptInput.Toolbar>
        </PromptInput.Shell>
      </PromptInput>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="grid justify-items-center">
      <Evening />
    </div>
  );
}
