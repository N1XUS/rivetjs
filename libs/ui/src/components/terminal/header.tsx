import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { terminalVariants } from "../../../styles/src/components/terminal/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartProps } from "../../utils/part-props.ts";
import { RunMark } from "../../utils/run-mark.tsx";
import type { RunMarkStatus } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { DisclosureHeading, DisclosureIndicator, DisclosureTrigger } from "../disclosure/disclosure.tsx";
import { useTerminalContext } from "./context.ts";
import type { TerminalStatus } from "./context.ts";

const SLOTS = terminalVariants();
const MARKS: Record<TerminalStatus, RunMarkStatus> = {
  running: "running",
  passed: "done",
  failed: "failed",
  stopped: "stopped",
};

/** Props of the head of the card. */
export interface TerminalHeaderProps {
  /** What stands before the arrow. @default Mark, Title over Command, Duration */
  children?: Content;
  /** Heading level in the outline of the page. @default 3 */
  level?: number;
  /** Added to the classes of the button, and wins over them. */
  class?: string;
}

/** The head: a button that folds the output. The arrow at its end is always there. */
export const TerminalHeader = (props: TerminalHeaderProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "level", "class"]);
  return (
    <DisclosureHeading class={SLOTS.heading()} level={local.level ?? 3}>
      <DisclosureTrigger class={composeSlotClassName(SLOTS.header, local.class)} data-slot="terminal-header">
        {local.children ?? (
          <>
            <TerminalMark />
            <span class={SLOTS.text()}>
              <TerminalTitle />
              <TerminalCommand />
            </span>
            <TerminalDuration />
          </>
        )}
        <DisclosureIndicator class={SLOTS.indicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** Props of the mark, which draws itself from the status. */
export interface TerminalMarkProps {
  /** Added to the classes of the mark. */
  class?: string;
}

/** The ring that turns while the command runs, then the sign of how it ended. */
export const TerminalMark = (props: TerminalMarkProps): JSX.Element => {
  const { status } = useTerminalContext("Terminal.Mark");
  return <RunMark class={props.class} data-slot="terminal-mark" status={MARKS[status()]} />;
};

/** Says what the command is about, or how it stands. New words replace the old ones softly. */
export const TerminalTitle = (props: ElementProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { title } = useTerminalContext("Terminal.Title");
  return (
    <StatusLine
      data-slot="terminal-title"
      {...(rest as {})}
      class={composeSlotClassName(SLOTS.title, local.class)}
      words={title()}
    />
  );
};

/** Shows the command as it was typed, from left to right in every language. */
export const TerminalCommand = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { command } = useTerminalContext("Terminal.Command");
  return (
    <span
      data-slot="terminal-command"
      {...rest}
      class={composeSlotClassName(SLOTS.command, local.class)}
      dir="ltr"
    >
      {local.children ?? command()}
    </span>
  );
};

/** Shows how long the command has taken so far. */
export const TerminalDuration = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { duration } = useTerminalContext("Terminal.Duration");
  return (
    <span data-slot="terminal-duration" {...rest} class={composeSlotClassName(SLOTS.duration, local.class)}>
      {local.children ?? duration()}
    </span>
  );
};
