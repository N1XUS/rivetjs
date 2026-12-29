import type { IconNode } from "@rivetjs/kit/icon";
import type { Content } from "@rivetjs/runtime/jsx-runtime";
import { Heart, Laugh, PartyPopper, ThumbsUp } from "lucide";

/** One reaction that people can put on a message. */
export interface SwipeReplyReaction {
  /** Tells the reactions apart, and is what your app stores. */
  id: string;
  /** Names the reaction for screen readers. */
  label: string;
  /** Lucide icon data, an emoji, or a function that draws a picture: it is called for the bar and for the message. */
  icon: IconNode | string | (() => Content);
  /** Colours an icon of lucide. An emoji or a picture keeps its own. @default "default" */
  color?: "default" | "accent" | "danger" | "warning" | "success" | "violet";
  /** Whether the icon is filled with its colour. */
  isFilled?: boolean;
}

export const DEFAULT_REACTIONS: readonly SwipeReplyReaction[] = [
  { id: "heart", label: "Heart", icon: Heart, color: "danger", isFilled: true },
  { id: "thumbs-up", label: "Thumbs up", icon: ThumbsUp, color: "accent" },
  { id: "laugh", label: "Laugh", icon: Laugh, color: "warning" },
  { id: "party", label: "Party", icon: PartyPopper, color: "violet" },
];
