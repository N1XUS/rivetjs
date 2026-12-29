import { attachTerminal } from "@rivetjs/cdk/terminal";
import type { TerminalController, TerminalLine } from "@rivetjs/cdk/terminal";
import { onCleanup } from "@rivetjs/reactivity";
import { bindRef, For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { terminalVariants } from "../../../styles/src/components/terminal/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { DisclosureContent } from "../disclosure/disclosure.tsx";
import { useTerminalContext } from "./context.ts";

const SLOTS = terminalVariants();
const EMPTY_LINE: TerminalLine = { text: "" };

/** What a function child of `Terminal.Output` gets for each line. */
export interface TerminalLineState {
  /** The line with its colours, for `Terminal.Line` or for you. */
  line: () => TerminalLine;
  /** From 1, counted from the very first line, also when that one is not kept any more. */
  number: () => number;
}

/** Props of the window with the lines. */
export interface TerminalOutputProps extends ElementProps<"div"> {
  /** How one line is drawn: `(state) => <Terminal.Line line={state.line()} />`. */
  children?: (state: TerminalLineState) => Content;
}

/** The window with the lines. It stands at its end, and somebody who has scrolled up keeps the place. */
export const TerminalOutputPart = (props: TerminalOutputProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "ref"]);
  const { label, locale, output, visibleLines } = useTerminalContext("Terminal.Output");
  const draw = local.children;
  /** How many lines stand in the page. */
  const count = (): number => output().lines.length;
  /** Places of the lines counted from the very first one: a row stays while lines are dropped before it. */
  const places = (): number[] => {
    const { hidden } = output();
    return Array.from({ length: count() }, (_, i) => hidden + i);
  };
  /** Finds the line of a place, an empty one when it was dropped. */
  const lineAt = (place: number): TerminalLine => {
    const { lines, hidden } = output();
    return lines[place - hidden] ?? EMPTY_LINE;
  };
  let motion: TerminalController | undefined;
  onCleanup(() => motion?.destroy());
  return (
    <DisclosureContent class={SLOTS.content()} {...({ "data-terminal-content": "" } as {})}>
      <div class={SLOTS.frame()}>
        <div
          aria-label={label("output")}
          data-slot="terminal-output"
          role="region"
          tabIndex={0}
          {...rest}
          ref={(element) => {
            motion?.destroy();
            const lines = element?.querySelector<HTMLElement>("[data-terminal-lines]");
            motion = lines ? attachTerminal(element, lines) : undefined;
            bindRef(element, local.ref as never);
          }}
          class={composeSlotClassName(SLOTS.output, local.class)}
          data-over={count() > visibleLines() ? "true" : undefined}
          style={{
            "--terminal-rows": String(visibleLines()),
            "--terminal-lines": String(Math.max(1, count() + (output().hidden ? 1 : 0))),
          }}
        >
          <div class={SLOTS.sheet()}>
            {output().hidden > 0 && (
              <div class={SLOTS.hidden()} data-slot="terminal-hidden">
                {label("hidden")(new Intl.NumberFormat(locale).format(output().hidden), output().hidden)}
              </div>
            )}
            <div class={SLOTS.lines()} data-terminal-lines="">
              <For each={places} by={(place: number) => place}>
                {(place: () => number) =>
                  draw ? (
                    <div class={SLOTS.row()}>
                      {renderChildren(draw, {
                        line: () => lineAt(place()),
                        number: () => place() + 1,
                      } satisfies TerminalLineState)}
                    </div>
                  ) : (
                    <TerminalLinePart line={lineAt(place())} />
                  )
                }
              </For>
            </div>
          </div>
        </div>
      </div>
    </DisclosureContent>
  );
};

/** Props of one line in the window. */
export interface TerminalLineProps extends ElementProps<"div"> {
  /** The line to show, as `Terminal.Output` hands it out. */
  line: TerminalLine;
}

/** One line with its colours. */
export const TerminalLinePart = (props: TerminalLineProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "line"]);
  /** The pieces that look different, or the text alone. */
  const content = (): Content => {
    const { spans, text } = local.line;
    if (!spans) return text;
    return spans.map((span) => (
      <span class={SLOTS.span()} data-strong={span.isStrong ? "true" : undefined} data-tone={span.tone}>
        {span.text}
      </span>
    ));
  };
  return (
    <div
      data-slot="terminal-line"
      {...rest}
      class={composeSlotClassName(SLOTS.line, local.class)}
      data-tone={local.line.tone}
    >
      {content()}
    </div>
  );
};
