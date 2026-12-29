import { signal } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { For, ref, Show } from "@rivetjs/runtime/dom";
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { flyMessage } from "@rivetjs/ui/message-flight";
import { PromptInput } from "@rivetjs/ui/prompt-input";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";
import type { Message } from "./data.ts";

export function Chat(props: { messages: Signal<Message[]> }) {
  const quoted = signal<Message | null>(null);
  const page = ref<HTMLDivElement>();

  const answer = (message: Message) => {
    quoted.set(message);
    page()?.querySelector("textarea")?.focus();
  };
  /** Whoever speaks after somebody else begins a group. */
  const isFirst = (message: Message) => props.messages()[props.messages().findIndex((m) => m.id === message.id) - 1]?.author !== message.author;
  const react = (id: string, reaction: string | null) => props.messages.set(props.messages().map((m) => (m.id === id ? { ...m, reaction } : m)));
  const send = (text: string) => {
    const quote = quoted();
    const before = props.messages();
    props.messages.set([
      ...before,
      { id: `m${before.length + 1}`, author: "You", text, reaction: null, quote: quote ? { author: quote.author, text: quote.text } : undefined },
    ]);
    quoted.set(null);
  };

  const bubble = (message: () => Message) => (
    <SwipeReply
      isOwn={message().author === "You"}
      reaction={message().reaction}
      onReactionChange={(reaction) => react(message().id, reaction)}
      onReply={() => answer(message())}
    >
      <ChatMessage.Bubble class={message().author === "You" ? "bg-accent text-accent-foreground" : undefined}>
        <Show when={message().quote}>{(quote) => <ChatMessage.Quote author={quote().author}>{quote().text}</ChatMessage.Quote>}</Show>
        <Show when={message().photos}>
          {(photos) => (
            <ul class="grid grid-cols-3 gap-1">
              <For each={photos().slice(0, 6)} by={(photo) => photo.id}>
                {(photo) => (
                  <li>
                    <img src={photo().src} alt={photo().name} class="size-16 rounded-lg object-cover" />
                  </li>
                )}
              </For>
            </ul>
          )}
        </Show>
        <ChatMessage.Content>{message().text}</ChatMessage.Content>
      </ChatMessage.Bubble>
    </SwipeReply>
  );

  return (
    <div ref={page} class="flex h-full flex-col pt-13">
      <ChatConversation class="min-h-0 flex-1 overflow-x-hidden" aria-label="The island">
        <ChatConversation.Content isGrouped class="pt-16">
          <For each={props.messages()} by={(message) => message.id}>
            {(message) => (
              <Show
                when={message().author === "You"}
                fallback={
                  <ChatMessage.Assistant id={message().id} isGroupStart={isFirst(message())}>
                    <ChatMessage.Avatar src={message().image} fallback={message().author[0]} color="default" />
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
      <div class="p-4">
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
