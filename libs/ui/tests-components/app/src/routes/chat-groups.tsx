// `/chat-groups`: `ChatConversation.Content isGrouped`, static. A group of two and one of three, a reaction in the middle, another person right
// after the first, a time between two messages of one person; `#custom` = the same with other sizes, right to left.
import { ChatConversation } from "@rivetjs/ui/chat-conversation";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply } from "@rivetjs/ui/swipe-reply";

const Thread = (props: { id: string; class?: string; dir?: "rtl" }) => (
  <div id={props.id} dir={props.dir} class={`w-96 ${props.class ?? ""}`}>
    <ChatConversation>
      <ChatConversation.Content isGrouped>
        <ChatMessage.Assistant class="a1">
          <ChatMessage.Avatar fallback="ML" />
          <ChatMessage.Body>
            <ChatMessage.Bubble>Film starts at eight</ChatMessage.Bubble>
          </ChatMessage.Body>
        </ChatMessage.Assistant>
        <ChatMessage.Assistant class="a2">
          <ChatMessage.Avatar fallback="ML" />
          <ChatMessage.Body>
            <ChatMessage.Bubble>I am still at work, sorry. Go in without me if it gets late and keep the seat by the aisle.</ChatMessage.Bubble>
          </ChatMessage.Body>
        </ChatMessage.Assistant>
        <ChatMessage.Assistant class="b1" isGroupStart>
          <ChatMessage.Avatar fallback="TK" />
          <ChatMessage.Body>
            <ChatMessage.Bubble>Same here</ChatMessage.Bubble>
          </ChatMessage.Body>
        </ChatMessage.Assistant>
        <ChatMessage.User class="u1">
          <ChatMessage.Bubble>No stress</ChatMessage.Bubble>
          <ChatMessage.Meta>18:03</ChatMessage.Meta>
        </ChatMessage.User>
        <ChatMessage.User class="u2">
          <SwipeReply isOwn reaction="heart">
            <ChatMessage.Bubble>There is a bakery</ChatMessage.Bubble>
          </SwipeReply>
        </ChatMessage.User>
        <ChatMessage.User class="u3">
          <ChatMessage.Bubble>They still have the almond ones</ChatMessage.Bubble>
          <ChatMessage.Meta>18:04</ChatMessage.Meta>
        </ChatMessage.User>
        <ChatConversation.Time>18:24</ChatConversation.Time>
        <ChatMessage.User class="u4">
          <ChatMessage.Bubble>Row 14</ChatMessage.Bubble>
        </ChatMessage.User>
      </ChatConversation.Content>
    </ChatConversation>
  </div>
);

export default function ChatGroups() {
  return (
    <main class="flex gap-8 p-4">
      <Thread id="plain" />
      <Thread id="custom" dir="rtl" class="[&_.chat-message]:text-xl [&_.chat-message]:[--chat-message-bubble-radius:12px]" />
    </main>
  );
}
