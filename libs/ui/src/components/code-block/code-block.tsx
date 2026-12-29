import { highlight, languageLabel } from "@rivetjs/cdk/highlight";
import { Icon } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { Check, Copy } from "lucide";

import { codeBlockVariants } from "../../../styles/src/components/code-block/index.ts";
import { composeSlotClassName, composeTwRenderProps } from "../../utils/compose.tsx";
import { copyWithFeedback } from "../../utils/copy-feedback.tsx";
import { splitLive } from "../../utils/live.tsx";
import { ButtonRoot } from "../button/button.tsx";
import type { ButtonRootProps } from "../button/button.tsx";

const SLOTS = codeBlockVariants();

/** Props of a part that is a `div`: its attributes, a class and what stands in it. */
type DivProps = Omit<JSX.IntrinsicElements["div"], "class" | "children"> & {
  /** Added to our classes, and wins over them. */
  class?: string;
  /** What stands in this part, in your order. */
  children?: Content;
};

/** Code in a frame of its own, with a header above it when you give one. */
const CodeBlockRoot = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.base, local.class)} data-slot="code-block" {...rest}>
      {local.children}
    </div>
  );
};

/** The row above the code, for the name of the language and the copy button. */
const CodeBlockHeader = (props: DivProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div class={composeSlotClassName(SLOTS.header, local.class)} data-slot="code-block-header" {...rest}>
      {local.children}
    </div>
  );
};

/** Props of the name of the language in the header. */
interface CodeBlockLanguageProps extends Omit<JSX.IntrinsicElements["span"], "class" | "children"> {
  /** The language by its short name, shown by its full one: "ts" becomes "TypeScript". */
  language?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
  /** Your own text, such as the name of a file, in place of the language. */
  children?: Content;
}

/** The name of the language in the header, or a text of yours. */
const CodeBlockLanguage = (props: CodeBlockLanguageProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "language"]);
  return (
    <span class={composeSlotClassName(SLOTS.language, local.class)} data-slot="code-block-language" {...rest}>
      {local.children ?? languageLabel(local.language)}
    </span>
  );
};

/** Colours the code: every token in a `span` with a class for its kind, plain text without one. */
const renderTokens = (code: string, language: string | undefined, tokenClass: string): JSX.Element[] =>
  highlight(code, language).map((token) =>
    token.type === "plain" ? (
      (token.value as unknown as JSX.Element)
    ) : (
      <span class={`${tokenClass} ${tokenClass}--${token.type}`}>{token.value}</span>
    ),
  );

/** Props of the box that shows and scrolls the code. */
interface CodeBlockCodeProps extends Omit<JSX.IntrinsicElements["div"], "class" | "children"> {
  /**
   * The code to show, as a value or an accessor. An accessor colours it anew while it is still being
   * written.
   */
  code: string | (() => string);
  /**
   * The language by its short name (`ts`, `tsx`, `json`, `css`, `html`, `bash`, `py`, `sql`, `yaml`, `diff`,
   * `rust`, `go` …), which decides the colours.
   *
   * @default "plaintext"
   */
  language?: string;
  /** Breaks long lines instead of scrolling sideways. @default false */
  wrap?: boolean;
  /**
   * Names the box for screen readers, which can focus and scroll it.
   *
   * @default the name of the language + " code"
   */
  "aria-label"?: string;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** The code in colours, in a box that can be focused and scrolled. */
const CodeBlockCode = (props: CodeBlockCodeProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "code", "language", "wrap", "aria-label"]);
  const language = local.language ?? "plaintext";
  const code = local.code;
  const tokenClass = SLOTS.token();
  return (
    <div
      class={composeSlotClassName(SLOTS.code, local.class)}
      data-slot="code-block-code"
      data-language={language}
      data-wrap={local.wrap ? "true" : undefined}
      role="region"
      tabIndex={0}
      aria-label={local["aria-label"] ?? `${languageLabel(language)} code`}
      {...rest}
    >
      <pre class={SLOTS.pre()}>
        <code>
          {typeof code === "function"
            ? () => renderTokens(code(), language, tokenClass)
            : renderTokens(code, language, tokenClass)}
        </code>
      </pre>
    </div>
  );
};

/** Props of the button that copies the code, those of `Button`. */
interface CodeBlockCopyButtonProps extends Omit<ButtonRootProps, "children" | "onPress"> {
  /** What goes to the clipboard. A function is read at the press, for code that is still being written. */
  code: string | (() => string);
  /** Names the button for screen readers. @default "Copy code" */
  "aria-label"?: string;
  /** The name of the button while the check shows. @default "Copied" */
  copiedLabel?: string;
  /**
   * Said by screen readers when the browser refuses the copy. The code is selected then, ready for Ctrl+C or
   * Cmd+C.
   *
   * @default "Couldn’t copy, text selected"
   */
  failedLabel?: string;
  /** Called after the copy with whether the clipboard accepted it. */
  onCopy?: (copied: boolean) => void;
}

/** Finds the code the button belongs to, which is selected when the browser refuses the copy. */
const codeOf = (button: Element): Element | null | undefined =>
  button.closest('[data-slot="code-block"]')?.querySelector("pre code");

/** The button that puts the code on the clipboard. Its icon becomes a check for a moment when it worked. */
const CodeBlockCopyButton = (props: CodeBlockCopyButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "class",
    "code",
    "aria-label",
    "copiedLabel",
    "failedLabel",
    "onCopy",
  ]);
  const label = local["aria-label"] ?? "Copy code";
  const copiedLabel = local.copiedLabel ?? "Copied";
  const failedLabel = local.failedLabel;
  const onCopy = local.onCopy;
  const code = local.code;
  return (
    <ButtonRoot
      variant="ghost"
      size="sm"
      isIconOnly
      class={composeTwRenderProps(local.class as never, SLOTS.copyButton())}
      aria-label={label}
      data-slot="code-block-copy-button"
      data-copy-button=""
      onPress={(event) =>
        copyWithFeedback(
          event.target,
          typeof code === "function" ? code() : code,
          { label, copiedLabel, failedLabel },
          onCopy,
          undefined,
          codeOf,
        )
      }
      {...rest}
    >
      <Icon icon={Copy} size={14} class={SLOTS.copyIcon()} aria-hidden="true" />
      <Icon icon={Check} size={14} class={SLOTS.copiedIcon()} aria-hidden="true" />
    </ButtonRoot>
  );
};

export { CodeBlockRoot, CodeBlockHeader, CodeBlockLanguage, CodeBlockCode, CodeBlockCopyButton };
export type {
  DivProps as CodeBlockRootProps,
  DivProps as CodeBlockHeaderProps,
  CodeBlockLanguageProps,
  CodeBlockCodeProps,
  CodeBlockCopyButtonProps,
};
