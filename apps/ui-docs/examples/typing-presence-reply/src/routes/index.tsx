import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { flyMessage } from "@rivetjs/ui/message-flight";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { TypingPresence } from "@rivetjs/ui/typing-presence";

export const head = { title: "TypingPresence: A chat that answers" };

// #region demo
type Message = { id: number; isMine?: boolean; text: string; isTyping?: boolean };

const ANSWERS = [
  "Saturday at ten. I bring the drill, you bring breakfast.",
  "The long shelf goes over the desk. I measured twice this time.",
  "Perfect. The door code is still the old one.",
];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export function Shelf() {
  const messages = signal<Message[]>([
    { id: 1, text: "The shelves came! All seven boxes are in my hallway." },
    { id: 2, isMine: true, text: "Seven? I ordered five" },
    { id: 3, text: "Two are screws." },
  ]);
  let answered = 0;
  const send = async (text: string) => {
    const id = messages().at(-1)!.id + 1;
    messages.set([...messages(), { id, isMine: true, text }]);
    await wait(700);
    messages.set([...messages(), { id: id + 0.5, text: "", isTyping: true }]);
    await wait(1600);
    const answer = ANSWERS[answered++ % ANSWERS.length]!;
    messages.set(messages().map((each) => (each.id === id + 0.5 ? { ...each, isTyping: false, text: answer } : each)));
  };
  return (
    <div class="flex h-[calc(100dvh-2rem)] w-full max-w-md flex-col gap-3">
      <ChatConversation id="chat" class="min-h-0 flex-1" aria-label="Ivo">
        <ChatConversation.Content isGrouped>
          <For each={messages()} by={(message) => message.id}>
            {(message) =>
              message().isMine ? (
                <ChatMessage.User>
                  <ChatMessage.Bubble class="bg-accent text-accent-foreground">{message().text}</ChatMessage.Bubble>
                </ChatMessage.User>
              ) : (
                <ChatMessage.Assistant>
                  <ChatMessage.Body>
                    <TypingPresence name="Ivo" isTyping={message().isTyping}>
                      {message().text}
                    </TypingPresence>
                  </ChatMessage.Body>
                </ChatMessage.Assistant>
              )
            }
          </For>
        </ChatConversation.Content>
      </ChatConversation>
      <PromptInput layout="compact" flight={flyMessage} onSubmit={(text) => void send(text)}>
        <PromptInput.Shell>
          <PromptInput.Content>
            <PromptInput.TextArea id="text" placeholder="Message Ivo" />
          </PromptInput.Content>
          <PromptInput.Toolbar>
            <PromptInput.ToolbarEnd>
              <PromptInput.Send />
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
    <div class="flex min-h-dvh justify-center p-4">
      <Shelf />
    </div>
  );
}
