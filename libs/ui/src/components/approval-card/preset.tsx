import type { IconNode } from "@rivetjs/kit/icon";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { renderChildren, splitLive } from "../../utils/live.tsx";
import { ApprovalCardBody, ApprovalCardContent, ApprovalCardError, ApprovalCardUndoError } from "./body.tsx";
import { ApprovalCardDismissButton, ApprovalCardFooter, ApprovalCardUndoButton } from "./buttons.tsx";
import { ApprovalCardHeader, ApprovalCardHeading, ApprovalCardIcon } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import { ApprovalCardQuestions } from "./questions.tsx";
import { ApprovalCardResult } from "./result.tsx";
import { ApprovalCardRoot } from "./root.tsx";
import type { ApprovalCardRootProps } from "./root.tsx";

/** What an app passes to `ApprovalCard`, which draws all parts by itself. */
export interface ApprovalCardProps extends ApprovalCardRootProps {
  /** Picture in the tile: a lucide icon, or a function that draws your own; `null` removes the tile. @default ShieldAlert */
  icon?: IconNode | (() => Content) | null;
  /** The buttons, when the ones that come with the handlers are not enough. A function, for parts of the card in it. */
  actions?: Content | (() => Content);
  /** What is being approved: a command, a diff summary, a table. */
  children?: Content;
}

/** Draws the whole card: permission with a header, or questions that fold into one line. */
export const ApprovalCardPreset = (props: ApprovalCardProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["actions", "icon", "children"]);
  /** Tells whether the card has a header: questions do without, unless they have a title. */
  const hasHeader = (): boolean => props.title !== undefined || !props.questions;
  /** The title to ask with. A card for permission always needs one. */
  const title = (): string | undefined =>
    props.title ?? (props.questions ? undefined : (props.labels?.title ?? DEFAULT_LABELS.title));
  const icon = local.icon;
  return (
    <ApprovalCardRoot {...rest} title={title()}>
      {hasHeader() && (
        <ApprovalCardHeader>
          {icon !== null &&
            (typeof icon === "function" ? (
              <ApprovalCardIcon>{icon()}</ApprovalCardIcon>
            ) : (
              <ApprovalCardIcon icon={icon} />
            ))}
          <ApprovalCardHeading />
          <ApprovalCardUndoButton />
        </ApprovalCardHeader>
      )}
      <ApprovalCardBody>
        {local.children != null && <ApprovalCardContent>{local.children}</ApprovalCardContent>}
        {props.questions && <ApprovalCardQuestions />}
        <ApprovalCardError />
        {local.actions === undefined ? (
          <ApprovalCardFooter />
        ) : (
          <ApprovalCardFooter>{renderChildren(local.actions, undefined)}</ApprovalCardFooter>
        )}
      </ApprovalCardBody>
      {props.onUndo && <ApprovalCardUndoError />}
      {!hasHeader() && <ApprovalCardResult />}
      <ApprovalCardDismissButton />
    </ApprovalCardRoot>
  );
};
