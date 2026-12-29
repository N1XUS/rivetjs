import { ToggleButton as ToggleButtonPrimitive } from "@rivetjs/cdk/toggle-button";
import type {
  ToggleButtonProps as ToggleButtonPrimitiveProps,
  ToggleButtonRenderProps,
} from "@rivetjs/cdk/toggle-button";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef } from "@rivetjs/runtime/dom";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { EmojiReactionButtonVariants } from "../../../styles/src/components/emoji-reaction-button/index.ts";
import { emojiReactionButtonVariants } from "../../../styles/src/components/emoji-reaction-button/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { hop } from "../../utils/hop.ts";
import { hasLiveProp, renderClass, splitLive } from "../../utils/live.tsx";
import { rolledText } from "../../utils/rolled-text.ts";

const SLOTS = emojiReactionButtonVariants();

const HOP = { height: 0.56, scale: 1.2, duration: 420 };
/** Milliseconds until the count rolls, so that it follows the emoji. */
const COUNT_AFTER = 60;

/**
 * Milliseconds to wait for the choice, longer than a page takes to write it: a first click is written a task
 * later.
 */
const NO_ANSWER = 200;

/**
 * Lets the emoji hop once the button says that it is chosen. The app may refuse the choice, then nothing
 * hops.
 */
function hopWhenChosen(button: Element): void {
  const observer = new MutationObserver(() => {
    observer.disconnect();
    const emoji =
      button.getAttribute("aria-pressed") === "true" &&
      button.querySelector("[data-slot=emoji-reaction-button-emoji]");
    if (emoji) hop(emoji, HOP);
  });
  observer.observe(button, { attributeFilter: ["aria-pressed"] });
  setTimeout(() => observer.disconnect(), NO_ANSWER);
}

/** Props of the pill, those of the cdk `ToggleButton`. `size` is `"sm"`, `"md"`, the default, or `"lg"`. */
interface EmojiReactionButtonRootProps extends ToggleButtonPrimitiveProps, EmojiReactionButtonVariants {
  /**
   * Keeps the choice as it is and ignores presses. The button can still be focused, so screen readers say
   * it. Read once.
   *
   * @default false
   */
  isReadOnly?: boolean;
  /** Lets the emoji hop when you choose it, never when others do. Read once. @default true */
  isAnimated?: boolean;
}

/** A reaction to a message: a pill with an emoji and how many chose it. Pressed means that you did too. */
const EmojiReactionButtonRoot = (props: EmojiReactionButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "defaultSelected",
    "isAnimated",
    "isReadOnly",
    "isSelected",
    "onChange",
    "size",
  ]);
  /** The class of the pill, ours and the app's together. */
  const classOf = (): string | ((values: ToggleButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, emojiReactionButtonVariants({ size: local.size }).base());
  /** The class, worked out again for every state of the button when a part of it can change. */
  const cls = hasLiveProp(props, ["class", "size"])
    ? (values: ToggleButtonRenderProps) => renderClass(classOf(), values)
    : classOf();
  if (local.isReadOnly) {
    const fixed = local.isSelected as boolean | Signal<boolean> | undefined;
    /** Whether the pill is shown as chosen, which only the app can change here. */
    const selected = () => (typeof fixed === "function" ? fixed() : fixed) ?? local.defaultSelected ?? false;
    return (
      <ToggleButtonPrimitive
        data-slot="emoji-reaction-button"
        {...rest}
        class={cls}
        data-readonly="true"
        isSelected={selected()}
      >
        {local.children}
      </ToggleButtonPrimitive>
    );
  }
  const isAnimated = local.isAnimated !== false;
  return (
    <ToggleButtonPrimitive
      data-slot="emoji-reaction-button"
      {...rest}
      class={cls}
      onPress={(event) => {
        rest.onPress?.(event);
        if (isAnimated) hopWhenChosen(event.target);
      }}
      defaultSelected={local.defaultSelected}
      isSelected={local.isSelected}
      onChange={local.onChange}
    >
      {local.children}
    </ToggleButtonPrimitive>
  );
};

/** Props of a part that is a `span`: its attributes and a class. */
type EmojiReactionButtonPartProps = Omit<JSX.IntrinsicElements["span"], "class"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
};

/** Props of the number beside the emoji. */
interface EmojiReactionButtonCountProps extends EmojiReactionButtonPartProps {
  /**
   * Lets the digits roll to a new count. Only plain text rolls, anything else is shown as it is. Read once.
   *
   * @default true
   */
  isAnimated?: boolean;
}

/** The emoji of the pill, which hops when you choose it. */
const EmojiReactionButtonEmoji = (props: EmojiReactionButtonPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span
      class={composeSlotClassName(SLOTS.emoji, local.class)}
      data-slot="emoji-reaction-button-emoji"
      {...rest}
    >
      {local.children}
    </span>
  );
};

/** How many people chose this emoji. The digits roll to a new number. */
const EmojiReactionButtonCount = (props: EmojiReactionButtonCountProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isAnimated", "ref"]);
  const count = rolledText({ delay: COUNT_AFTER, isStill: local.isAnimated === false });
  return (
    <span
      class={composeSlotClassName(SLOTS.count, local.class)}
      data-slot="emoji-reaction-button-count"
      {...rest}
      ref={(element) => (count.on(element), bindRef(element, local.ref as never))}
    >
      {count.show(local.children)}
    </span>
  );
};

export { EmojiReactionButtonRoot, EmojiReactionButtonEmoji, EmojiReactionButtonCount };
export type { EmojiReactionButtonRootProps, EmojiReactionButtonPartProps, EmojiReactionButtonCountProps };
