import {
  EmojiReactionButtonCount,
  EmojiReactionButtonEmoji,
  EmojiReactionButtonRoot,
} from "./emoji-reaction-button.tsx";
import type {
  EmojiReactionButtonCountProps,
  EmojiReactionButtonPartProps,
  EmojiReactionButtonRootProps,
} from "./emoji-reaction-button.tsx";

/** A reaction to a message: a pill with an emoji and how many chose it. Pressed means that you did too. */
export const EmojiReactionButton = Object.assign(EmojiReactionButtonRoot, {
  Root: EmojiReactionButtonRoot,
  Emoji: EmojiReactionButtonEmoji,
  Count: EmojiReactionButtonCount,
});

/** The props of the parts by name, such as `EmojiReactionButton["CountProps"]`. */
export type EmojiReactionButton = {
  Props: EmojiReactionButtonRootProps;
  RootProps: EmojiReactionButtonRootProps;
  PartProps: EmojiReactionButtonPartProps;
  CountProps: EmojiReactionButtonCountProps;
};

export {
  EmojiReactionButtonRoot,
  EmojiReactionButtonEmoji,
  EmojiReactionButtonCount,
} from "./emoji-reaction-button.tsx";
export type {
  EmojiReactionButtonRootProps,
  EmojiReactionButtonRootProps as EmojiReactionButtonProps,
  EmojiReactionButtonPartProps,
  EmojiReactionButtonCountProps,
} from "./emoji-reaction-button.tsx";

export { emojiReactionButtonVariants } from "../../../styles/src/components/emoji-reaction-button/index.ts";

export type { EmojiReactionButtonVariants } from "../../../styles/src/components/emoji-reaction-button/index.ts";
