// Rivet addition (NOT a HeroUI port: HeroUI v3.2.6 has no emoji reaction button). Feature set inspired by commercial UI kits' public
// Emoji Reaction Button docs (a pill toggle with an emoji and a count; sizes sm / md / lg; `isReadOnly`; parts `.Emoji`,
// `.Count`); independent implementation, Rivet-authored styles on HeroUI tokens.
// - Root = cdk `ToggleButton` (`aria-pressed`, `data-selected`; `isSelected` value or two-way Signal / `defaultSelected` /
//   `onChange` / `isDisabled`; function `class` / `children` get the accessor render props).
// - `isReadOnly` (read once): the button keeps its selection (controlled by the passed value, `onChange` not called) and
//   carries `data-readonly="true"` (CSS: default cursor, no hover tint, no press scale); it stays focusable for screen readers.
// - Motion (docs/design/specs/2026-12-24-numbers-design.md): the emoji hops when you choose it, never when others do; the count rolls.
// - Emoji are content (text), not icons: the icon rule applies to UI glyphs, the reaction is the user's data.
import { ToggleButton as ToggleButtonPrimitive } from "@rivetjs/cdk/toggle-button";
import type { ToggleButtonProps as ToggleButtonPrimitiveProps, ToggleButtonRenderProps } from "@rivetjs/cdk/toggle-button";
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
/** The count follows the emoji. */
const COUNT_AFTER = 60;

/** Longer than a page takes to write a choice: a first click is written a task later. */
const NO_ANSWER = 200;

/** The app may refuse the choice, so the button itself says when it has been made. */
function hopWhenChosen(button: Element): void {
  const observer = new MutationObserver(() => {
    observer.disconnect();
    const emoji = button.getAttribute("aria-pressed") === "true" && button.querySelector("[data-slot=emoji-reaction-button-emoji]");
    if (emoji) hop(emoji, HOP);
  });
  observer.observe(button, { attributeFilter: ["aria-pressed"] });
  setTimeout(() => observer.disconnect(), NO_ANSWER);
}

/* -------------------------------------------------------------------------------------------------
 * EmojiReactionButton Root
 * -----------------------------------------------------------------------------------------------*/
interface EmojiReactionButtonRootProps extends ToggleButtonPrimitiveProps, EmojiReactionButtonVariants {
  /** Whether the button keeps its selection and ignores presses (still focusable). */
  isReadOnly?: boolean;
  /**
   * The emoji hops when you choose it. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
}

const EmojiReactionButtonRoot = (props: EmojiReactionButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "defaultSelected", "isAnimated", "isReadOnly", "isSelected", "onChange", "size"]);
  const classOf = (): string | ((values: ToggleButtonRenderProps) => string) =>
    composeTwRenderProps(local.class as never, emojiReactionButtonVariants({ size: local.size }).base());
  const cls = hasLiveProp(props, ["class", "size"]) ? (values: ToggleButtonRenderProps) => renderClass(classOf(), values) : classOf();
  if (local.isReadOnly) {
    const fixed = local.isSelected as boolean | Signal<boolean> | undefined;
    const selected = () => (typeof fixed === "function" ? fixed() : fixed) ?? local.defaultSelected ?? false;
    return (
      <ToggleButtonPrimitive data-slot="emoji-reaction-button" {...rest} class={cls} data-readonly="true" isSelected={selected()}>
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

/* -------------------------------------------------------------------------------------------------
 * EmojiReactionButton Emoji / Count
 * -----------------------------------------------------------------------------------------------*/
type EmojiReactionButtonPartProps = Omit<JSX.IntrinsicElements["span"], "class"> & { class?: string };

interface EmojiReactionButtonCountProps extends EmojiReactionButtonPartProps {
  /**
   * Digits roll to a new count. For plain text; anything else is shown as it is. Read once at mount.
   * @default true
   */
  isAnimated?: boolean;
}

const EmojiReactionButtonEmoji = (props: EmojiReactionButtonPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  return (
    <span class={composeSlotClassName(SLOTS.emoji, local.class)} data-slot="emoji-reaction-button-emoji" {...rest}>
      {local.children}
    </span>
  );
};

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
