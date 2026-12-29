import { visuallyHidden } from "@rivetjs/cdk/a11y";
import { clearCopyStatus, copyWithStatus } from "@rivetjs/cdk/clipboard";
import type { CopyStatus } from "@rivetjs/cdk/clipboard";
import { Tooltip } from "@rivetjs/cdk/tooltip";
import { Icon } from "@rivetjs/kit/icon";
import { batch, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, ref as createRef } from "@rivetjs/runtime/dom";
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

/** Words of the button, for another language or another tone. */
interface CopyButtonLabels {
  /** Name of a button without a label. Say what is copied if you can. @default "Copy" */
  copy?: string;
  /** Label and message after a copy. @default "Copied" */
  copied?: string;
  /** Label after the browser has refused. @default "Try again" */
  retry?: string;
  /** Message after the browser has refused. @default "Couldn’t copy" */
  refused?: string;
  /** The same message when the text of `source` is selected now. @default "Couldn’t copy, text selected" */
  selected?: string;
}

/** Props of the button. Size, variant and the rest are those of `Button`. */
interface CopyButtonRootProps extends Omit<ButtonRootProps, "children" | "class" | "isIconOnly" | "onPress"> {
  /** The label. Without it the button shows the icon alone; give it an `aria-label` that says what is copied. */
  children?: Content;
  /** The text to copy. A function is asked at press time. Without it the text of `source` is copied. */
  text?: string | (() => string);
  /**
   * The element that shows the text: a ref, a function or a CSS selector. When the browser refuses to copy, the
   * text in it is selected, ready for Ctrl+C or Cmd+C.
   */
  source?: string | (() => Element | null | undefined);
  /** The icon at rest, e.g. a chain for "Copy link"; `null` for none. The check and the alert stay. */
  icon?: Content | null;
  /** Words of yours. What is missing stays English. */
  labels?: CopyButtonLabels;
  /** Called with whether the clipboard took the text. */
  onCopy?: (copied: boolean) => void;
  /** How it went: `"copied"`, `"refused"`, and `undefined` when the button is at rest again. */
  onStatusChange?: (status: CopyStatus | undefined) => void;
  /** How long "copied" shows, in ms. @default 1800 */
  copiedFor?: number;
  /** How long a refusal shows, in ms. @default 3200 */
  refusedFor?: number;
  /** Added to our classes, and wins over them. */
  class?: string;
}

const WORDS: Required<CopyButtonLabels> = {
  copy: "Copy",
  copied: "Copied",
  retry: "Try again",
  refused: "Couldn’t copy",
  selected: "Couldn’t copy, text selected",
};

/** One word of the button: the one of the app, or ours. */
const wordOf = (labels: CopyButtonLabels | undefined, name: keyof CopyButtonLabels): string =>
  labels?.[name] ?? WORDS[name];

/** The message for a state, empty while the button is at rest. */
const messageOf = (
  status: CopyStatus | undefined,
  isSelected: boolean,
  labels: CopyButtonLabels | undefined,
): string => {
  if (!status) return "";
  if (status === "copied") return wordOf(labels, "copied");
  return wordOf(labels, isSelected ? "selected" : "refused");
};

/** The element that shows the text to copy, `null` when there is none. */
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

/** Takes the value, so that `icon` is read once: every read makes its elements anew. */
const iconOf = (own: Content | null | undefined): Content => (own === undefined ? <Icon icon={Copy} /> : own);

/** A button that copies a text and says how it went: in its icon, its label and one spoken message. */
const CopyButtonRoot = (props: CopyButtonRootProps): JSX.Element => {
  portalTheme();
  const [local, rest] = splitLive(props, [
    "aria-label",
    "children",
    "class",
    "copiedFor",
    "icon",
    "labels",
    "onCopy",
    "onStatusChange",
    "ref",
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
  /** The label for the state, or the one of the app at rest. */
  const label = (): Content => {
    const current = status();
    if (current === "copied") return wordOf(local.labels, "copied");
    if (current === "refused") return wordOf(local.labels, "retry");
    return local.children;
  };
  /** Shows how the copy went, or that the button is at rest again. */
  const showStatus = (element: Element, next: CopyStatus | undefined, isSelected: boolean): void => {
    if (next && next === untrack(status)) replay(element);
    batch(() => {
      status.set(next);
      message.set(messageOf(next, isSelected, local.labels));
      // A label says "Copied" itself; what a refusal means needs the longer message.
      tip.set(next === "refused" || (next === "copied" && !hasLabel));
    });
    local.onStatusChange?.(next);
  };
  /** Copies the text, and tells the app whether that worked. */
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
      onStatus: (next, isSelected) => showStatus(element, next, isSelected),
    }).then((copied) => local.onCopy?.(copied));
  };

  return (
    <>
      <ButtonRoot
        {...(rest as ButtonRootProps)}
        ref={(element) => {
          bindRef(element, button as never);
          bindRef(element, local.ref as never);
        }}
        aria-label={local["aria-label"] ?? (hasLabel ? undefined : wordOf(local.labels, "copy"))}
        class={composeSlotClassName(SLOTS.base, local.class)}
        data-slot="copy-button"
        data-status={status()}
        isIconOnly={!hasLabel}
        size={local.size}
        variant={local.variant ?? "ghost"}
        onPress={() => copy()}
      >
        <span class={SLOTS.icon()} aria-hidden="true" data-slot="copy-button-icon">
          {"icon" in props ? (
            <span class={SLOTS.copy()}>{iconOf(local.icon)}</span>
          ) : (
            <Icon icon={Copy} size={16} class={SLOTS.copy()} />
          )}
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

/** The words of the tooltip. They stay while it fades out, although the message is gone by then. */
const shownMessage = (message: () => string, isOpen: () => boolean): (() => string) => {
  let last = "";
  return () => (isOpen() ? (last = message() || last) : last);
};

export { CopyButtonRoot };
export type { CopyButtonRootProps, CopyButtonLabels };
