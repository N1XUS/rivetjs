import { Icon } from "@rivetjs/kit/icon";
import type { IconNode } from "@rivetjs/kit/icon";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";
import { ShieldAlert } from "lucide";

import { approvalCardVariants } from "../../../styles/src/components/approval-card/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import { RunMark } from "../../utils/run-mark.tsx";
import { StatusLine } from "../../utils/status-line.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import { useCard } from "./context.ts";
import { markOf } from "./status-mark.ts";
import type { ApprovalCardPartProps, ApprovalCardTextProps } from "./types.ts";

const SLOTS = approvalCardVariants();

/** Row with the icon tile, the title and the description. It stays when the card is answered. */
export const ApprovalCardHeader = (props: ApprovalCardPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.header, local.class)} data-slot="approval-card-header">
      {local.children}
    </div>
  );
};

/** The two lines beside the tile: title and description. */
export const ApprovalCardHeading = (props: ApprovalCardPartProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  return (
    <div {...rest} class={composeSlotClassName(SLOTS.heading, local.class)} data-slot="approval-card-heading">
      {local.children ?? (
        <>
          <ApprovalCardTitle />
          <ApprovalCardDescription />
        </>
      )}
    </div>
  );
};

/** Props of the tile, which takes every attribute of a span. */
export interface ApprovalCardIconProps extends PartProps<"span"> {
  /** A lucide icon for the tile. @default ShieldAlert */
  icon?: IconNode;
}

/** Tinted tile; the tone of the card sets its colour. The answer turns the picture into a tick or a bar. */
export const ApprovalCardIcon = (props: ApprovalCardIconProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "icon"]);
  const { flow } = useCard("ApprovalCard.Icon");
  return (
    <span
      data-slot="approval-card-icon"
      aria-hidden="true"
      {...rest}
      class={composeSlotClassName(SLOTS.icon, local.class)}
    >
      <span class={SLOTS.picture()}>
        {local.children ?? <Icon icon={local.icon ?? ShieldAlert} size={20} />}
      </span>
      <RunMark class={SLOTS.mark()} status={markOf(flow.status())} />
    </span>
  );
};

/** Props of the first line, which takes every attribute of a paragraph. */
export interface ApprovalCardTitleProps extends ApprovalCardTextProps {
  /** Makes it a heading of this level. Without it a paragraph. */
  level?: 2 | 3 | 4 | 5 | 6;
}

/** Names the card for assistive technology. @default the `title` of the card, then its `result` */
export const ApprovalCardTitle = (props: ApprovalCardTitleProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children", "id", "level"]);
  const { id, words } = useCard("ApprovalCard.Title");
  return (
    <p
      role={local.level ? "heading" : undefined}
      aria-level={local.level}
      data-slot="approval-card-title"
      {...rest}
      id={(local.id as string | undefined) ?? `${id}-title`}
      class={composeSlotClassName(SLOTS.title, local.class)}
    >
      {local.children ?? <StatusLine words={words.title()} />}
    </p>
  );
};

/** Explains the title in one line. @default the `description` of the card, then its `resultDescription` */
export const ApprovalCardDescription = (props: ApprovalCardTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["class", "children"]);
  const { words } = useCard("ApprovalCard.Description");
  return (
    <p
      data-slot="approval-card-description"
      {...rest}
      class={composeSlotClassName(SLOTS.description, local.class)}
    >
      {local.children ?? <StatusLine words={words.description()} />}
    </p>
  );
};
