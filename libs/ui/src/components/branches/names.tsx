import { Icon } from "@rivetjs/kit/icon";
import { untrack } from "@rivetjs/reactivity";
import { For } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";
import { ChevronsDownUp, ChevronsUpDown, GitBranch } from "lucide";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { renderChildren, splitLive } from "../../utils/live.tsx";
import type { ElementProps, PartChildren } from "../../utils/part-props.ts";
import { useCommit, useGraph } from "./context.ts";
import type { BranchesEnd, BranchesNameState } from "./types.ts";

const SLOTS = branchesVariants();
const NO_ENDS: readonly string[] = [];

/** Props of the end of a row, which takes every attribute of a `span`. */
export interface BranchesNamesProps extends ElementProps<"span"> {
  /** How a name or a fold is drawn. @default (end) => end().type === "fold" ? <Branches.Fold branch={end().branch} /> : <Branches.Name branch={end().branch} /> */
  children?: (end: () => BranchesEnd) => Content;
}

/** Names of the branches that end at this commit, and buttons for those that were merged into it. */
export const BranchesNames = (props: BranchesNamesProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["children", "class"]);
  const { view } = useGraph("Branches.Names");
  const { commit } = useCommit("Branches.Names");
  /** Lists what stands here as "fold photos" and "name main": keys, so that each keeps its button. */
  const ends = (): readonly string[] => {
    const row = view().rows.get(commit().id);
    if (!row) return NO_ENDS;
    return [...row.folds.map((name) => `fold ${name}`), ...row.names.map((name) => `name ${name}`)];
  };
  return (
    <span
      data-slot="branches-names"
      {...rest}
      class={composeSlotClassName(SLOTS.names, local.class)}
      data-branches-names=""
    >
      <For each={ends()} by={(key) => key}>
        {(key) => {
          /** Reads the key of this place back into a kind and a name. */
          const end = (): BranchesEnd => endOf(key());
          if (local.children) return local.children(end);
          const { branch, type } = untrack(end);
          return type === "fold" ? <BranchesFold branch={branch} /> : <BranchesName branch={branch} />;
        }}
      </For>
    </span>
  );
};

/** Splits a key such as "fold photos" into what it is made of. */
const endOf = (key: string): BranchesEnd => ({
  type: key.slice(0, 4) as BranchesEnd["type"],
  branch: key.slice(5),
});

/** Props of a name, which takes every attribute of a `button`. */
export interface BranchesNameProps extends ElementProps<"button"> {
  /** Name of the branch, from the function child of `Names`. */
  branch: string;
  /** What is seen in it. It is a button, so no buttons and links in it. @default an icon and the name */
  children?: PartChildren<BranchesNameState>;
}

/** Press: this branch. Drag onto another name: merge. M, arrows, Enter: the same with the keys. */
export const BranchesName = (props: BranchesNameProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["branch", "children", "class", "disabled", "onClick", "style"]);
  const { isDisabled, state, view } = useGraph("Branches.Name");
  const name = untrack(() => local.branch);
  const item: BranchesNameState = {
    name,
    color: () => view().lines.get(name)?.color ?? "",
    isCurrent: () => view().current === name,
    defaultChildren: () => (
      <>
        <Icon icon={GitBranch} class={SLOTS.mark()} />
        <span class={SLOTS.word()} dir="ltr">
          {name}
        </span>
      </>
    ),
  };
  return (
    <button
      type="button"
      data-slot="branches-name"
      {...rest}
      aria-keyshortcuts="M"
      aria-pressed={item.isCurrent() ? "true" : "false"}
      class={composeSlotClassName(SLOTS.name, local.class)}
      data-branches-name={name}
      data-rk="m"
      disabled={isDisabled() || local.disabled}
      style={{ "--branches-color": item.color(), ...((local.style as object | undefined) ?? {}) }}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.switchTo(name);
      }}
    >
      {local.children === undefined ? item.defaultChildren() : renderChildren(local.children, item)}
    </button>
  );
};

/** Props of the button that folds, which takes every attribute of a `button`. */
export interface BranchesFoldProps extends ElementProps<"button"> {
  /** Name of the merged branch, from the function child of `Names`. */
  branch: string;
  /** What is seen in it. @default two icons, one of which is seen, and the number of commits */
  children?: Content;
}

/** Puts the commits of a merged branch away into the merge, or shows them again. */
export const BranchesFold = (props: BranchesFoldProps): JSX.Element => {
  const [local, rest] = splitLive(props, ["branch", "children", "class", "onClick"]);
  const { label, locale, state, view } = useGraph("Branches.Fold");
  const name = untrack(() => local.branch);
  /** Counts the commits that go away with the branch. */
  const count = (): number => view().lines.get(name)?.count ?? 0;
  /** Tells whether they are put away already. */
  const isFolded = (): boolean => state.folded().includes(name);
  return (
    <button
      type="button"
      data-slot="branches-fold"
      {...rest}
      aria-expanded={isFolded() ? "false" : "true"}
      aria-label={label(isFolded() ? "unfold" : "fold")(name, count())}
      class={composeSlotClassName(SLOTS.fold, local.class)}
      data-branches-fold={name}
      onClick={(event) => {
        if (appFirst(local.onClick, event)) state.fold(name, !untrack(isFolded));
      }}
    >
      {local.children ?? (
        <>
          <Icon icon={ChevronsDownUp} />
          <Icon icon={ChevronsUpDown} />
          <span>{new Intl.NumberFormat(locale).format(count())}</span>
        </>
      )}
    </button>
  );
};
