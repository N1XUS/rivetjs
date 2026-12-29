// The copy buttons of `ChatMessageActions` and `CodeBlock`: `@rivetjs/cdk/clipboard` `copyWithStatus` for buttons that show the
// result with attributes only, so their markup is two icons and no signal, and nothing runs before the press.
// - Copied: `data-copied="true"` and the copied label (the icons swap in CSS).
// - Refused: `data-copy-failed="true"`, the alert icon (made here, on demand), the source text selected so Ctrl+C / Cmd+C
//   works, and one spoken message.
import { announce } from "@rivetjs/cdk/a11y";
import { copyWithStatus } from "@rivetjs/cdk/clipboard";
import { CircleAlert, createElement } from "lucide";

export interface CopyFeedbackLabels {
  label: string;
  copiedLabel: string;
  /** Spoken after a refusal. @default "Couldn’t copy, text selected" */
  failedLabel?: string;
}

/** Copies `text` and shows the result on the closest `[data-copy-button]` of `from`; `source` finds the element that shows the text. */
export function copyWithFeedback(
  from: EventTarget | null,
  text: string,
  labels: CopyFeedbackLabels,
  onCopy?: (copied: boolean) => void,
  resetAfter = 2000,
  source?: (button: Element) => Element | null | undefined,
): void {
  const button = ((from as Element | null)?.closest?.("[data-copy-button]") as HTMLElement | null) ?? null;
  void copyWithStatus(button ?? {}, {
    text,
    source: button && source?.(button),
    copiedFor: resetAfter,
    onStatus: (status, isSelected) => {
      if (!button) return;
      button.removeAttribute("data-copied");
      button.removeAttribute("data-copy-failed");
      button.querySelector("[data-copy-alert]")?.remove();
      button.setAttribute("aria-label", status === "copied" ? labels.copiedLabel : labels.label);
      if (status) button.setAttribute(status === "copied" ? "data-copied" : "data-copy-failed", "true");
      if (status !== "refused") return;
      const size = button.querySelector("svg")?.getAttribute("width") ?? "16";
      button.append(createElement(CircleAlert, { width: size, height: size, "aria-hidden": "true", "data-copy-alert": "" }));
      announce(isSelected ? (labels.failedLabel ?? "Couldn’t copy, text selected") : "Couldn’t copy");
    },
  }).then((copied) => onCopy?.(copied));
}
