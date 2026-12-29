import type { ButtonProps } from "@rivetjs/cdk/button";
import type { MorphButtonStatus } from "@rivetjs/cdk/morph-button";
import type { TextAnimation, TextAnimationName } from "@rivetjs/cdk/text-transition";
import { onCleanup, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import { createId } from "@rivetjs/runtime/id";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { morphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import type { MorphButtonVariants } from "../../../styles/src/components/morph-button/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { createButtonState } from "./button-state.ts";
import { MorphButtonContext } from "./context.ts";
import type { MorphButtonState } from "./context.ts";
import { IdleButton } from "./idle.tsx";
import { wordOf } from "./labels.ts";
import type { MorphButtonLabels } from "./labels.ts";
import { FailureReason } from "./reason.tsx";
import { MorphButtonShape } from "./shape.tsx";

const SLOTS = morphButtonVariants();

/** What an app passes to `MorphButton`: its label, what happens on a press, and what it turns into. */
export interface MorphButtonRootProps extends ElementProps<"div"> {
  /**
   * The word on the button. Plain text changes into the next word letter by letter; a label with elements in it (a price in bold, a badge)
   * goes and comes as one piece.
   */
  children?: Content;
  /** Stands before the word while the button rests. */
  icon?: Content;
  /** A picture that goes along, into the progress and on into the card: its address, or your own element. */
  thumbnail?: string | Content;
  /**
   * Renders what the button turns into at the end. Without it the button comes back. Each `MorphButton.Item` in it arrives on its own;
   * without any its children do, so give text an element.
   */
  card?: (button: MorphButtonState) => Content;
  /** What the button shows, when the app decides it itself. */
  status?: Given<MorphButtonStatus>;
  /** What it shows at first, when the button decides. @default "idle" */
  defaultStatus?: MorphButtonStatus;
  /** The status changed, or should change when the app holds it. */
  onStatusChange?: (status: MorphButtonStatus) => void;
  /**
   * How much is done, `0` to `100`. Left out, a picture gets a bar that only says that something happens; without a picture the word
   * changes and a loader turns.
   */
  progress?: number;
  /** The number as text, on the page and for a screen reader: "3 of 12 files". There is room for the text of `100`. @default "42%" */
  formatProgress?: (percent: number) => string;
  /** Every word but the one on the button. */
  labels?: Partial<MorphButtonLabels>;
  /** Why it failed, for people: a text, or a function of what the promise was rejected with. */
  error?: string | ((error: unknown) => string);
  /** Drawn in the place of that text, a link for example. The words of `error` are still what is read out. */
  renderError?: (button: MorphButtonState) => Content;
  /** Where that text goes: under the button, or beside its end while there is room. @default "bottom" */
  errorSide?: "bottom" | "end";
  /**
   * How words change: a preset of TextSwap or a recipe, such as `sharedLetters` of `@rivetjs/cdk/text-transition` (equal letters travel
   * to their new places). By default letters hand over to letters.
   */
  textAnimation?: TextAnimationName | TextAnimation;
  /** Before the word after a failure. `null`: none. @default an arrow that turns back, where an icon or a bar has made room for it */
  retryIcon?: Content | null;
  /** Shown when the work is done. `null`: none. @default a check that is drawn */
  doneIcon?: Content | null;
  /**
   * The button was pressed. Return a promise and the button does the rest: progress until it settles, then the tick, then the card, or
   * the button again. Rejected, it says so and the next press calls this again.
   */
  onPress?: () => unknown;
  /** For the button itself: `type="submit"`, `form`, `aria-label`, `id`, `ref`, `class`. The other props go to the element around it. */
  buttonProps?: Omit<
    ButtonProps,
    "children" | "class" | "isDisabled" | "isPending" | "onPress" | "render"
  > & {
    /** Added to our classes of the button, and wins over them. */
    class?: string;
  };
  /** Turns presses off. A button that already works goes on. */
  isDisabled?: boolean;
  /** The edge of the button that stays where it is while it grows. @default "center" */
  align?: MorphButtonVariants["align"];
  /** Where a card has room: above, below, or both. @default "center" */
  side?: MorphButtonVariants["side"];
}

const KEYS = [
  "align",
  "buttonProps",
  "card",
  "children",
  "class",
  "defaultStatus",
  "doneIcon",
  "error",
  "errorSide",
  "formatProgress",
  "icon",
  "isDisabled",
  "labels",
  "onKeyDown",
  "onPointerDown",
  "onPress",
  "onStatusChange",
  "progress",
  "ref",
  "renderError",
  "retryIcon",
  "side",
  "status",
  "textAnimation",
  "thumbnail",
] as const;

/** A button that becomes its own progress, then a tick, then a card. */
export const MorphButtonRoot = (props: MorphButtonRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, KEYS);
  const root = createRef<HTMLDivElement>();
  const button = createButtonState(local, root);
  const errorId = createId();
  const { look, shared } = button;
  clientEffect(button.follow, { when: "interaction" });
  onCleanup(button.destroy);

  /** What a screen reader says after a change: why it failed, or the word of the status. */
  const announced = (): string => {
    const word = wordOf(local.labels, shared.status());
    return shared.status() === "failed" ? shared.error() || word : word;
  };
  return (
    <div
      data-slot="morph-button"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={morphButtonVariants({ align: local.align, side: local.side }).base({ class: local.class })}
      data-morph-button=""
      data-status={look.first}
      data-look={look.isBar ? "bar" : "word"}
      data-icon={local.icon === undefined ? undefined : ""}
      data-photo={look.hasPhoto ? "" : undefined}
      data-error-side={untrack(() => local.errorSide) ?? "bottom"}
      data-retry={look.retry}
      data-done={look.done}
      onPointerDown={(event) => {
        local.onPointerDown?.(event);
        button.attach()?.press(event);
      }}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) button.attach()?.key(event);
      }}
    >
      <Provider token={MorphButtonContext} value={shared}>
        <div class={SLOTS.place()} data-morph-place="">
          <FailureReason id={errorId} texts={local} button={button} />
          <MorphButtonShape content={local} button={button} />
        </div>
        <IdleButton errorId={errorId} content={local} button={button} />
      </Provider>
      <span class={SLOTS.status()} role="status">
        {announced()}
      </span>
    </div>
  );
};
