// CopyButton: copies a text and shows how it went. Spec: docs/design/specs/2026-12-23-voice-components-design.md.
// - The button is the ui Button (sizes, variants, disabled). Behaviour = `@rivetjs/cdk/clipboard` `copyWithStatus`: copied, or
//   refused with the source text selected so Ctrl+C / Cmd+C still works; back to rest by itself.
// - The state is `data-status` on the button (tint, icon and motion are CSS). The label swaps with TextSwap, the message is
//   spoken once by a `role="status"` element beside the button and shown in a tooltip when the button has no room for it.
// - Nothing runs before the first press; the server prints the resting button.
import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { clearCopyStatus, copyWithStatus } from "@rivetjs/cdk/clipboard";
import type { CopyStatus } from "@rivetjs/cdk/clipboard";
import { Tooltip } from "@rivetjs/cdk/tooltip";
import { Icon } from "@rivetjs/kit/icon";
import { batch, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, CircleAlert, Copy } from "lucide";

import { copyButtonVariants } from "../../../styles/src/components/copy-button/index.ts";
import { tooltipVariants } from "../../../styles/src/components/tooltip/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { portalTheme } from "../../utils/portal-theme.ts";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";
import { TextSwapRoot } from "../text-swap/text-swap.tsx";

const SLOTS = copyButtonVariants();
const TOOLTIP = tooltipVariants();

/** Words the button uses. */
interface CopyButtonLabels {
  /** Label and message after a copy. @default "Copied" */
  copied?: string;
  /** Label after a refusal. @default "Try again" */
  retry?: string;
  /** Message after a refusal. @default "Couldn’t copy" */
  refused?: string;
  /** Message after a refusal when the source text is selected now. @default "Couldn’t copy, text selected" */
  selected?: string;
}

interface CopyButtonRootProps extends Omit<ButtonRootProps, "children" | "class" | "isIconOnly" | "onPress" | "ref"> {
  /** The label. Without it the button shows the icon alone; give it an `aria-label` that says what is copied. */
  children?: Content;
  /** The text to copy. A function is asked at press time. Without it the text of `source` is copied. */
  text?: string | (() => string);
  /**
   * The element that shows the text: a ref, a function or a CSS selector. The browser can refuse a copy; the text in `source` is
   * then selected, ready for Ctrl+C / Cmd+C.
   */
  source?: string | (() => Element | null | undefined);
  labels?: CopyButtonLabels;
  /** Called with whether the clipboard took the text. */
  onCopy?: (copied: boolean) => void;
  /** How long "copied" shows, in ms. @default 1800 */
  copiedFor?: number;
  /** How long a refusal shows, in ms. @default 3200 */
  refusedFor?: number;
  class?: string;
}

const sourceOf = (button: Element, source: CopyButtonRootProps["source"]): Element | null =>
  (typeof source === "string" ? button.ownerDocument.querySelector(source) : source?.()) ?? null;

/** Starts the CSS motion of a state again when the same state comes twice in a row. */
const replay = (button: Element): void => {
  for (const animation of button.getAnimations?.() ?? [])
    if ("animationName" in animation) {
      animation.cancel();
      animation.play();
    }
};

const CopyButtonRoot = (props: CopyButtonRootProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "aria-label",
    "children",
    "class",
    "copiedFor",
    "labels",
    "onCopy",
    "refusedFor",
    "size",
    "source",
    "text",
    "variant",
  ]);
  const hasLabel = local.children !== undefined && local.children !== null;
  const status = signal<CopyStatus | undefined>(undefined);
  const message = signal("");
  const tip = signal(false);
  const button = createRef<HTMLButtonElement>();
  onCleanup(() => {
    const element = untrack(button);
    if (element) clearCopyStatus(element);
  });
  const label = (): Content => {
    const current = status();
    if (current === "copied") return local.labels?.copied ?? "Copied";
    if (current === "refused") return local.labels?.retry ?? "Try again";
    return local.children;
  };
  const copy = (): void => {
    const element = untrack(button);
    if (!element) return;
    // Emptied first, so the same message is spoken again after another press.
    message.set("");
    void copyWithStatus(element, {
      text: local.text,
      source: sourceOf(element, local.source),
      copiedFor: local.copiedFor,
      refusedFor: local.refusedFor,
      onStatus: (next, isSelected) => {
        const labels = local.labels;
        if (next && next === untrack(status)) replay(element);
        batch(() => {
          status.set(next);
          message.set(
            next === "copied"
              ? (labels?.copied ?? "Copied")
              : next === "refused"
                ? isSelected
                  ? (labels?.selected ?? "Couldn’t copy, text selected")
                  : (labels?.refused ?? "Couldn’t copy")
                : "",
          );
          // A label says "Copied" itself; what a refusal means needs the longer message.
          tip.set(next === "refused" || (next === "copied" && !hasLabel));
        });
      },
    }).then((copied) => local.onCopy?.(copied));
  };
  return (
    <>
      <ButtonRoot
        {...(rest as ButtonRootProps)}
        ref={button}
        aria-label={local["aria-label"] ?? (hasLabel ? undefined : "Copy")}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-slot="copy-button"
        data-status={status()}
        isIconOnly={!hasLabel}
        size={local.size}
        variant={local.variant ?? "ghost"}
        onPress={() => copy()}
      >
        <span class={SLOTS.icon()} aria-hidden="true" data-slot="copy-button-icon">
          <Icon icon={Copy} size={16} class={SLOTS.copy()} />
          <Icon icon={Check} size={16} class={SLOTS.check()} />
          <Icon icon={CircleAlert} size={16} class={SLOTS.alert()} />
        </span>
        {hasLabel ? <TextSwapRoot animation="letters">{label()}</TextSwapRoot> : null}
      </ButtonRoot>
      <span role="status" style={visuallyHidden} data-slot="copy-button-status">
        {message()}
      </span>
      <Tooltip
        class={TOOLTIP.base()}
        data-slot="copy-button-message"
        isOpen={tip()}
        offset={6}
        triggerRef={button}
        onOpenChange={(isOpen) => {
          if (!isOpen) tip.set(false);
        }}
      >
        {shownMessage(message, tip)}
      </Tooltip>
    </>
  );
};

/** The tooltip keeps its words while it fades out. */
const shownMessage = (message: () => string, isOpen: () => boolean): (() => string) => {
  let last = "";
  return () => (isOpen() ? (last = message() || last) : last);
};

export { CopyButtonRoot };
export type { CopyButtonRootProps, CopyButtonLabels };
