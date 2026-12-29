import { ChatMessage } from "@rivetjs/ui/chat-message";
import { SwipeReply, type SwipeReplyReaction } from "@rivetjs/ui/swipe-reply";

import bell from "../assets/icon-bell.png?image";
import cat from "../assets/icon-cat-badge.png?image";
import compass from "../assets/icon-compass.png?image";

export const head = { title: "SwipeReply: Custom Reaction" };

// #region demo
const STICKERS: SwipeReplyReaction[] = [
  { id: "cat", label: "Cat", icon: () => <img src={cat.src} alt="" /> },
  { id: "compass", label: "On my way", icon: () => <img src={compass.src} alt="" /> },
  { id: "bell", label: "Remind me", icon: () => <img src={bell.src} alt="" /> },
];

export function CustomReaction() {
  return (
    <ChatMessage.Assistant>
      <SwipeReply
        id="news"
        reactions={STICKERS}
        defaultReaction="cat"
        renderBar={() => (
          <SwipeReply.Bar>
            <SwipeReply.Reactions>
              {(sticker) => (
                <SwipeReply.Reaction reaction={sticker().id} class="relative aria-pressed:bg-transparent">
                  {(state) => (
                    <>
                      {state.defaultChildren()}
                      <span
                        data-on={state.isPicked() ? "" : undefined}
                        class="absolute bottom-1 h-0.5 w-4 rounded-full bg-accent opacity-0 data-on:opacity-100"
                      />
                    </>
                  )}
                </SwipeReply.Reaction>
              )}
            </SwipeReply.Reactions>
          </SwipeReply.Bar>
        )}
      >
        <ChatMessage.Bubble>The night train leaves at 22:10 from platform 7.</ChatMessage.Bubble>
      </SwipeReply>
    </ChatMessage.Assistant>
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <CustomReaction />
    </div>
  );
}
