import { signal } from "@rivetjs/reactivity";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { Input } from "@rivetjs/ui/input";
import { SwipeReply, type SwipeReplyReaction } from "@rivetjs/ui/swipe-reply";
import { Heart, ThumbsUp } from "lucide";

export const head = { title: "SwipeReply: Other Languages" };

// #region demo
const REACTIONS: SwipeReplyReaction[] = [
  { id: "heart", label: "לב", icon: Heart, color: "danger", isFilled: true },
  { id: "thumbs-up", label: "אהבתי", icon: ThumbsUp, color: "accent" },
];
const LABELS = {
  reply: "השב",
  react: (current?: string) => (current ? `תגובה, עכשיו ${current}` : "תגובה"),
  reactions: "תגובות",
};

export function Languages() {
  const quoted = signal<string | null>(null);
  const text = "הרכבת ב-8:20, רציף 4";
  return (
    <div id="chat" dir="rtl" lang="he" class="flex w-full max-w-sm flex-col gap-6 overflow-x-clip p-2">
      <ChatMessage.Assistant>
        <SwipeReply labels={LABELS} reactions={REACTIONS} onReply={() => quoted.set(text)}>
          <ChatMessage.Bubble>{text}</ChatMessage.Bubble>
        </SwipeReply>
      </ChatMessage.Assistant>
      <div>
        <SwipeReply.Quote text={quoted()} author="נועה" labels={{ dismiss: "ביטול התשובה" }} onDismiss={() => quoted.set(null)} />
        <Input fullWidth placeholder="הודעה" aria-label="הודעה" />
      </div>
    </div>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Languages />
    </div>
  );
}
