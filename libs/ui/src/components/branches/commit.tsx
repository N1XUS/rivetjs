import type { BranchesCommit, BranchesRow } from "@rivetjs/cdk/branches";
import { untrack } from "@rivetjs/reactivity";
import { Provider } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren, PartProps } from "../../utils/part-props.ts";
import { BranchesActions } from "./actions.tsx";
import { CommitContext, useCommit, useGraph } from "./context.ts";
import { BranchesNames } from "./names.tsx";
import type { BranchesCommitState } from "./types.ts";

const SLOTS = branchesVariants();
const NO_NAMES: readonly string[] = [];

/** Props of one row, which takes every attribute of an `li`. */
export interface BranchesCommitProps extends ElementProps<"li"> {
  /** The commit to write, from the function child of `Graph`. */
  commit: BranchesCommit;
  /** Parts and elements of yours, next to each other. `Names` stands directly in it. @default Text, Names and Actions */
  children?: PartChildren<BranchesCommitState>;
}

/** One row: the words of a commit, the names that end at it, and its actions once it is open. */
export const BranchesCommitRow = (props: BranchesCommitProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class", "commit", "style"]);
  const { label, state, view } = useGraph("Branches.Commit");
  let known = untrack(() => view().rows.get(local.commit.id));
  /** Reads the commit as the app has it now. */
  const commit = (): BranchesCommit => local.commit;
  /** Reads what the picture says of this row, the last known one when it just left. */
  const row = (): BranchesRow | undefined => (known = view().rows.get(commit().id) ?? known);
  /** Tells whether the branch has no commit of its own yet. */
  const isEmpty = (): boolean => commit().state === "empty";
  const item: BranchesCommitState = {
    commit,
    title: () => commit().title || (isEmpty() ? label("empty") : ""),
    description: () => commit().description ?? (isEmpty() ? label("emptyDescription") : ""),
    color: () => row()?.color ?? "",
    isCurrent: () => view().lines.get(view().current)?.tip === commit().id,
    isOpen: () => row()?.isOpen ?? false,
    names: () => row()?.names ?? NO_NAMES,
    toggle: () => state.open(untrack(item.isOpen) ? null : untrack(commit).id),
    defaultChildren: () => (
      <>
        <BranchesText />
        <BranchesNames />
        <BranchesActions />
      </>
    ),
  };
  return (
    <li
      data-slot="branches-commit"
      {...rest}
      class={composeSlotClassName(SLOTS.commit, local.class)}
      data-branches-row={commit().id}
      data-empty={isEmpty() ? "" : undefined}
      data-open={item.isOpen() ? "" : undefined}
      data-stopped={commit().state === "stopped" ? "" : undefined}
      style={{
        "--branches-size": item.isOpen() ? String(row()!.size) : undefined,
        ...((local.style as object | undefined) ?? {}),
      }}
    >
      <Provider token={CommitContext} value={item}>
        {local.children === undefined ? item.defaultChildren() : renderChildren(local.children, item)}
      </Provider>
    </li>
  );
};

/** Props of the words in a row, which take every attribute of a `div`. */
export interface BranchesTextProps extends ElementProps<"div"> {
  /** What is seen of the commit. The row stays one button with the title as its name; links and buttons in here keep their press. @default Title and Description */
  children?: PartChildren<BranchesCommitState>;
}

/** The words of a commit, over one button that opens and closes the row. */
export const BranchesText = (props: BranchesTextProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { view } = useGraph("Branches.Text");
  const item = useCommit("Branches.Text");
  /** Draws our two lines, also for an app that adds to them. */
  const defaultChildren = (): Content => (
    <>
      <BranchesTitle />
      <BranchesDescription />
    </>
  );
  /** Tells whether Tab goes to this row at first: only to the one on top. */
  const isFirst = (): boolean => view().rows.keys().next().value === item.commit().id;
  return (
    <div data-slot="branches-text" {...rest} class={composeSlotClassName(SLOTS.text, local.class)}>
      <button
        type="button"
        aria-expanded={item.isOpen()}
        aria-label={[item.title(), item.description()].filter(Boolean).join(", ")}
        class={SLOTS.press()}
        data-branches-press=""
        data-rk="ArrowDown ArrowUp Home End"
        tabIndex={untrack(isFirst) ? 0 : -1}
        onClick={() => item.toggle()}
      />
      {local.children === undefined
        ? defaultChildren()
        : renderChildren(local.children, { ...item, defaultChildren })}
    </div>
  );
};

/** First line of the message, cut when it is too long. */
export const BranchesTitle = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { title } = useCommit("Branches.Title");
  return (
    <span
      dir="auto"
      data-slot="branches-title"
      {...rest}
      class={composeSlotClassName(SLOTS.title, local.class)}
    >
      {local.children ?? <span data-branches-title="">{title()}</span>}
    </span>
  );
};

/** The second line of a row: who and when. */
export const BranchesDescription = (props: PartProps<"span">): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { description } = useCommit("Branches.Description");
  return (
    <span
      dir="auto"
      data-slot="branches-description"
      {...rest}
      class={composeSlotClassName(SLOTS.description, local.class)}
    >
      {local.children ?? description()}
    </span>
  );
};
