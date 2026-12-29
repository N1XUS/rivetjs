import { signal } from "@rivetjs/reactivity";
import { AnimatedNumber } from "@rivetjs/ui/animated-number";
import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply, type SwipeReplyReaction } from "@rivetjs/ui/swipe-reply";
import { Check, Clock, X } from "lucide";

export const head = { title: "SwipeReply: Own reactions" };

// #region demo
const ANSWERS: SwipeReplyReaction[] = [
  { id: "in", label: "I am in", icon: Check, color: "success" },
  { id: "late", label: "I come later", icon: Clock, color: "warning" },
  { id: "out", label: "Not today", icon: X, color: "danger" },
];

export function Lunch() {
  const answer = signal<string | null>(null);
  return (
    <ChatMessage.Assistant id="lunch" class="max-w-sm">
      <ChatMessage.Avatar fallback="RT" color="default" />
      <ChatMessage.Body class="gap-4">
        <SwipeReply reactions={ANSWERS} reaction={answer()} onReactionChange={(next) => answer.set(next)}>
          <ChatMessage.Bubble>Noodles at half past twelve? The place by the canal, table for six.</ChatMessage.Bubble>
        </SwipeReply>
        <ChatMessage.Meta id="lunch-count">
          <AnimatedNumber value={answer() === "in" || answer() === "late" ? 5 : 4} /> people are coming
        </ChatMessage.Meta>
      </ChatMessage.Body>
    </ChatMessage.Assistant>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Lunch />
    </div>
  );
}
