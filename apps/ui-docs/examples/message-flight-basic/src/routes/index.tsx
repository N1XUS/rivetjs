import { signal } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { flyMessage } from "@rivetjs/ui/message-flight";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { PromptSuggestion } from "@rivetjs/ui/prompt-suggestion";

export const head = { title: "Message flight" };

// #region demo
interface Message {
  id: number;
  isMine: boolean;
  text: string;
}

const REPLIES = ["On my way!", "Yes, five minutes", "Which door?"];

export function Crew() {
  const messages = signal<Message[]>([
    { id: 1, isMine: false, text: "We are at the pier. The ferry is already in." },
    { id: 2, isMine: true, text: "Two of us are still at the bakery" },
    { id: 3, isMine: false, text: "Get the almond ones. And hurry, the queue is moving. We keep you a place at the front, next to the bikes." },
    { id: 4, isMine: false, text: "Are you coming?" },
  ]);
  const send = (text: string) => messages.set([...messages(), { id: messages().length + 1, isMine: true, text }]);

  return (
    <div class="flex h-[calc(100dvh-3rem)] w-full flex-col gap-3 sm:max-h-112 sm:max-w-sm">
      <ChatConversation id="crew" class="min-h-0 flex-1" aria-label="Crew">
        <ChatConversation.Content isGrouped>
          <For each={messages()} by={(message) => message.id}>
            {(message) =>
              message().isMine ? (
                <ChatMessage.User>
                  <ChatMessage.Bubble class="bg-accent text-accent-foreground">{message().text}</ChatMessage.Bubble>
                </ChatMessage.User>
              ) : (
                <ChatMessage.Assistant>
                  <ChatMessage.Avatar fallback="M" color="default" />
                  <ChatMessage.Body>
                    <ChatMessage.Bubble>{message().text}</ChatMessage.Bubble>
                  </ChatMessage.Body>
                </ChatMessage.Assistant>
              )
            }
          </For>
        </ChatConversation.Content>
      </ChatConversation>
      <PromptSuggestion>
        <PromptSuggestion.Items>
          {REPLIES.map((text, i) => (
            <PromptSuggestion.Item
              id={`reply-${i}`}
              onPress={(event) => {
                flyMessage(event.target);
                send(text);
              }}
            >
              {text}
            </PromptSuggestion.Item>
          ))}
        </PromptSuggestion.Items>
      </PromptSuggestion>
      <PromptInput layout="compact" flight={flyMessage} onSubmit={send}>
        <PromptInput.Shell>
          <PromptInput.Content>
            <PromptInput.TextArea id="crew-text" placeholder="Message" />
          </PromptInput.Content>
          <PromptInput.Toolbar>
            <PromptInput.ToolbarEnd>
              <PromptInput.Send id="crew-send" />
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
    <div class="flex min-h-dvh items-center justify-center p-6 [:where(&>*)]:max-w-full">
      <Crew />
    </div>
  );
}
