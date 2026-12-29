import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { subagentsVariants } from "../../../styles/src/components/subagents/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { ElementProps } from "../../utils/part-props.ts";
import { rolledText } from "../../utils/rolled-text.ts";
import { RunMark } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import { DisclosureHeading, DisclosureIndicator, DisclosureTrigger } from "../disclosure/disclosure.tsx";
import { useSubagentsContext } from "./context.ts";

const SLOTS = subagentsVariants();

/** Props of the head of the card. */
export interface SubagentsHeaderProps {
  /** What stands before the arrow. @default the mark, Title and Count */
  children?: Content;
  /** Heading level in the outline of the page. @default 3 */
  level?: number;
  /** Added to the classes of the button, and wins over them. */
  class?: string;
}

/** The head: a button that folds the list. The arrow at its end is always there. */
export const SubagentsHeader = (props: SubagentsHeaderProps): JSX.Element => {
  const [local] = splitLive(props, ["children", "level", "class"]);
  const { status } = useSubagentsContext("Subagents.Header");
  return (
    <DisclosureHeading class={SLOTS.heading()} level={local.level ?? 3}>
      <DisclosureTrigger class={composeSlotClassName(SLOTS.header, local.class)} data-slot="subagents-header">
        {local.children ?? (
          <>
            <RunMark data-slot="subagents-mark" status={status()} />
            <SubagentsTitle />
            <SubagentsCount />
          </>
        )}
        <DisclosureIndicator class={SLOTS.indicator()} />
      </DisclosureTrigger>
    </DisclosureHeading>
  );
};

/** Says how all of them stand. New words replace the old ones softly. */
export const SubagentsTitle = (props: ElementProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { title } = useSubagentsContext("Subagents.Title");
  return (
    <span data-slot="subagents-title" {...rest} class={composeSlotClassName(SLOTS.title, local.class)}>
      <StatusLine words={title()} />
    </span>
  );
};

/** Says how many are done, such as "2 of 3". Its digits roll. */
export const SubagentsCount = (props: ElementProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["class"]);
  const { done, label, total } = useSubagentsContext("Subagents.Count");
  const count = rolledText();
  return (
    <span data-slot="subagents-count" {...rest} class={composeSlotClassName(SLOTS.count, local.class)}>
      <span ref={(element) => count.on(element)}>{count.show(label("count")(done(), total()), done())}</span>
    </span>
  );
};
