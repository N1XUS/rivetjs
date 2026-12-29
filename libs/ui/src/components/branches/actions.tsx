import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { GitBranchPlus } from "lucide";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { ButtonRoot } from "../button/button.tsx";
import { CopyButtonRoot } from "../copy-button/copy-button.tsx";
import type { CopyButtonRootProps } from "../copy-button/copy-button.tsx";
import { useCommit, useGraph } from "./context.ts";
import type { BranchesCommitState, ButtonProps } from "./types.ts";

const SLOTS = branchesVariants();

/** How much of an id is shown: enough to tell it from the others. */
const SHORT_ID = 7;

/** Props of the row of actions, which takes every attribute of a `div`. */
export interface BranchesActionsProps extends ElementProps<"div"> {
  /** Under an open commit, one row high (`openRows`). @default BranchHere with `onBranch`, and CopyId */
  children?: PartChildren<BranchesCommitState>;
}

/** What can be done with an open commit. Drawn when the commit is opened for the first time. */
export const BranchesActions = (props: BranchesActionsProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { hasBranch, wasOpened } = useGraph("Branches.Actions");
  const item = useCommit("Branches.Actions");
  /** Draws our two buttons, also for an app that adds to them. */
  const defaultChildren = (): Content => (
    <>
      {hasBranch() ? <BranchesBranchHere /> : null}
      <BranchesCopyId />
    </>
  );
  /** Tells whether the row needs its actions, or still shows them while it closes. */
  const isDrawn = (): boolean => item.isOpen() || wasOpened(untrack(item.commit).id);
  return (
    <>
      {isDrawn() ? (
        <div
          data-slot="branches-actions"
          {...rest}
          class={composeSlotClassName(SLOTS.actions, local.class)}
          data-branches-actions=""
          inert={!item.isOpen()}
        >
          {local.children === undefined
            ? defaultChildren()
            : renderChildren(local.children, { ...item, defaultChildren })}
        </div>
      ) : null}
    </>
  );
};

/** Asks the app for a new branch from this commit. */
export const BranchesBranchHere = (props: ButtonProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "isDisabled", "onPress"]);
  const { isDisabled, label, state } = useGraph("Branches.BranchHere");
  const { commit } = useCommit("Branches.BranchHere");
  return (
    <ButtonRoot
      data-slot="branches-branch-here"
      size="sm"
      variant="tertiary"
      {...rest}
      class={composeSlotClassName(SLOTS.action, local.class)}
      isDisabled={isDisabled() || !!local.isDisabled}
      onPress={(event) => {
        local.onPress?.(event);
        state.branchFrom(untrack(commit).id);
      }}
    >
      {local.children ?? (
        <>
          <Icon icon={GitBranchPlus} class={SLOTS.mark()} />
          {label("branchHere")}
        </>
      )}
    </ButtonRoot>
  );
};

/** Copies the whole id, and shows its first seven characters. */
export const BranchesCopyId = (props: Omit<CopyButtonRootProps, "text">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { label } = useGraph("Branches.CopyId");
  const { commit } = useCommit("Branches.CopyId");
  return (
    <CopyButtonRoot
      aria-label={label("copyId")}
      icon={null}
      labels={{ copied: label("copied") }}
      size="sm"
      variant="tertiary"
      {...rest}
      class={composeSlotClassName(SLOTS.id, local.class)}
      text={() => untrack(commit).id}
    >
      {local.children ?? commit().id.slice(0, SHORT_ID)}
    </CopyButtonRoot>
  );
};
