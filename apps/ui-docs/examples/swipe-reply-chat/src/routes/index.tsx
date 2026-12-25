import { signal } from "@rivetjs/reactivity";
import { For, ref, Show } from "@rivetjs/runtime/dom";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { flyMessage } from "@rivetjs/ui/message-flight";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

export const head = { title: "SwipeReply: Chat" };

// #region demo
interface Message {
  id: string;
  author: string;
  initials: string;
  text: string;
  reaction: string | null;
  isOwn?: boolean;
  /** The message this one answers. */
  quote?: { author: string; text: string };
}

const MESSAGES: Message[] = [
  { id: "m1", author: "Ilse", initials: "IV", text: "Soup night on Friday, who cooks?", reaction: "party" },
  { id: "m2", author: "You", initials: "", text: "I do the pumpkin one", reaction: null, isOwn: true },
  {
    id: "m3",
    author: "Dario",
    initials: "DM",
    text: "I can bring the big pot. It holds twelve litres, so nobody has to count bowls this time.",
    reaction: null,
  },
  { id: "m4", author: "Ilse", initials: "IV", text: "Bread is on me", reaction: null },
];

export function Chat() {
  const messages = signal(MESSAGES);
  const quoted = signal<Message | null>(null);
  const page = ref<HTMLDivElement>();

  const answer = (message: Message) => {
    quoted.set(message);
    page()?.querySelector("textarea")?.focus();
  };
  /** Whoever speaks after somebody else begins a group. */
  const isFirst = (message: Message) => messages()[messages().findIndex((m) => m.id === message.id) - 1]?.author !== message.author;
  const react = (id: string, reaction: string | null) => messages.set(messages().map((m) => (m.id === id ? { ...m, reaction } : m)));
  const send = (text: string) => {
    const quote = quoted();
    messages.set([
      ...messages(),
      {
        id: `m${messages().length + 1}`,
        author: "You",
        initials: "",
        text,
        reaction: null,
        isOwn: true,
        quote: quote ? { author: quote.author, text: quote.text } : undefined,
      },
    ]);
    quoted.set(null);
  };

  const bubble = (message: () => Message) => (
    <SwipeReply
      isOwn={message().isOwn}
      reaction={message().reaction}
      onReactionChange={(reaction) => react(message().id, reaction)}
      onReply={() => answer(message())}
    >
      <ChatMessage.Bubble class={message().isOwn ? "bg-accent text-accent-foreground" : undefined}>
        <Show when={message().quote}>{(quote) => <ChatMessage.Quote author={quote().author}>{quote().text}</ChatMessage.Quote>}</Show>
        <ChatMessage.Content>{message().text}</ChatMessage.Content>
      </ChatMessage.Bubble>
    </SwipeReply>
  );

  return (
    <div ref={page} class="flex h-dvh w-full max-w-md flex-col">
      <ChatConversation class="overflow-x-hidden" aria-label="Soup night">
        <ChatConversation.Content isGrouped class="pt-16">
          <For each={messages()} by={(message) => message.id}>
            {(message) => (
              <Show
                when={message().isOwn}
                fallback={
                  <ChatMessage.Assistant id={message().id} isGroupStart={isFirst(message())}>
                    <ChatMessage.Avatar fallback={message().initials} color="default" />
                    <ChatMessage.Body>{bubble(message)}</ChatMessage.Body>
                  </ChatMessage.Assistant>
                }
              >
                <ChatMessage.User id={message().id}>{bubble(message)}</ChatMessage.User>
              </Show>
            )}
          </For>
        </ChatConversation.Content>
      </ChatConversation>
      <div class="p-4 pt-0">
        <SwipeReply.Quote author={quoted()?.author} text={quoted()?.text} onDismiss={() => quoted.set(null)} />
        <PromptInput layout="compact" flight={flyMessage} onSubmit={send}>
          <PromptInput.Shell>
            <PromptInput.Content>
              <PromptInput.TextArea id="chat-text" placeholder="Message" />
            </PromptInput.Content>
            <PromptInput.Toolbar>
              <PromptInput.ToolbarEnd>
                <PromptInput.Send />
              </PromptInput.ToolbarEnd>
            </PromptInput.Toolbar>
          </PromptInput.Shell>
        </PromptInput>
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex justify-center">
      <Chat />
    </div>
  );
}
