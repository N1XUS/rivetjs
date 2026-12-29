import { announce } from "@rivetjs/cdk/a11y";
import type { DisclosureProps } from "@rivetjs/cdk/disclosure";
import { useLocale } from "@rivetjs/cdk/i18n";
import { computed, onCleanup, signal, untrack } from "@rivetjs/reactivity";
import type { Signal } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { terminalVariants } from "../../../styles/src/components/terminal/index.ts";
import { autoFold } from "../../utils/auto-fold.ts";
import type { RunPhase } from "../../utils/auto-fold.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import type { Given } from "../../utils/given.ts";
import { splitLive } from "../../utils/live.tsx";
import { DisclosureRoot } from "../disclosure/disclosure.tsx";
import { TerminalContext } from "./context.ts";
import type { TerminalContextValue, TerminalStatus } from "./context.ts";
import { TerminalHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { TerminalLabels } from "./labels.ts";
import { toOutput } from "./output-value.ts";
import type { TerminalOutputValue } from "./output-value.ts";
import { TerminalOutputPart } from "./output.tsx";

const SLOTS = terminalVariants();

/** The ring closes, the words are read, then it folds. */
const FOLD_AFTER = 900;
const PHASES: Record<TerminalStatus, RunPhase> = {
  running: "working",
  passed: "passed",
  failed: "over",
  stopped: "over",
};

/** Props of the disclosure around a terminal that have another type or no place here. */
type Replaced = "class" | "children" | "title" | "isExpanded" | "render" | "id";

/** What an app says about a command. All of it is live. */
export interface TerminalRootProps extends Omit<DisclosureProps, Replaced> {
  /** Id of the card in the page. */
  id?: string;
  /** How the command stands right now. @default "running" */
  status?: TerminalStatus;
  /** What it is about, in plain words: "Tests passed". @default the label of the status */
  title?: string;
  /** The command itself, shown below the title. */
  command?: string;
  /**
   * What it printed: a text as the command wrote it (colour codes become colours of the theme), lines of your own, or
   * the value `streamOutput` and `writeOutput` of `@rivetjs/cdk/terminal` keep.
   */
  output?: TerminalOutputValue;
  /** Milliseconds it has taken so far. */
  duration?: number;
  /** How many of the last lines are kept in the page. @default 500 */
  maxLines?: number;
  /** Lines seen at once; the others are reached by scrolling. @default 5 */
  visibleLines?: number;
  /** Open or folded: a value, an accessor or a two-way Signal. */
  isExpanded?: Given<boolean>;
  /** Whether it is open at the start. @default open, unless it has passed already */
  defaultExpanded?: boolean;
  /** Opens when a run begins and folds a moment after it passed. @default true */
  isAutoFolding?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<TerminalLabels>;
  /** The parts in your order, with anything of yours between them. @default Terminal.Header and Terminal.Output */
  children?: Content;
  /** Added to our classes, and wins over them. */
  class?: string;
}

/** What a command prints, line by line, in a card that folds into its head when the command passed. */
export const TerminalRoot = (props: TerminalRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, [
    "children",
    "class",
    "command",
    "defaultExpanded",
    "duration",
    "isAutoFolding",
    "isExpanded",
    "labels",
    "maxLines",
    "onExpandedChange",
    "output",
    "ref",
    "status",
    "title",
    "visibleLines",
  ]);
  const { locale } = useLocale();
  const root = createRef<HTMLElement>();
  /** How the command stands, also when the app says nothing. */
  const status = (): TerminalStatus => local.status ?? "running";
  const own = signal(untrack(() => local.defaultExpanded ?? status() !== "passed"));
  /** Looks up a text: the one of the app, or ours. */
  const label = <K extends keyof TerminalLabels>(key: K): TerminalLabels[K] =>
    local.labels?.[key] ?? DEFAULT_LABELS[key];
  /** The words of the head, written by the app or named after the status. */
  const title = (): string => local.title ?? label(status());
  const output = computed(() => toOutput(local.output, local.maxLines ?? 500));

  const fold = autoFold({
    own,
    given: () => local.isExpanded,
    onChange: (next) => local.onExpandedChange?.(next),
    phase: () => PHASES[status()],
    content: () => root()?.querySelector("[data-terminal-content]"),
    delay: FOLD_AFTER,
    isEnabled: () => local.isAutoFolding !== false,
  });
  let announced = untrack(status);
  clientEffect(
    () => {
      const next = status();
      fold.follow();
      if (next === announced) return;
      announced = next;
      // The end is said once; that it runs again is what somebody has just asked for.
      if (next !== "running") announce(untrack(title));
    },
    { when: "interaction" },
  );
  onCleanup(fold.stop);

  const context: TerminalContextValue = {
    status,
    title,
    command: () => local.command,
    output,
    duration: () => (local.duration === undefined ? undefined : label("duration")(local.duration, locale)),
    isExpanded: fold.isExpanded,
    label,
    visibleLines: () => local.visibleLines ?? 5,
    locale,
  };
  /** The disclosure around the parts. A function: the parts in it read the context. */
  const card = () => (
    <DisclosureRoot
      data-slot="terminal"
      {...rest}
      ref={(element: HTMLDivElement | null) => {
        if (element) (root as unknown as Signal<HTMLElement>).set(element);
        bindRef(element as never, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      isExpanded={fold.isExpanded()}
      onExpandedChange={fold.toggle}
      {...({ "data-status": status } as {})}
    >
      {local.children ?? (
        <>
          <TerminalHeader />
          <TerminalOutputPart />
        </>
      )}
    </DisclosureRoot>
  );
  return (
    <Provider token={TerminalContext} value={context}>
      {card()}
    </Provider>
  );
};
