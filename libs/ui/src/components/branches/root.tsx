import type { BranchesBranch, BranchesCommit, BranchesPick } from "@rivetjs/cdk/branches";
import { useLocale } from "@rivetjs/cdk/i18n";
import { onCleanup, signal, untrack } from "@rivetjs/reactivity";
import { bindRef, clientEffect, Provider, ref as createRef } from "@rivetjs/runtime/dom";
import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { branchesVariants } from "../../../styles/src/components/branches/index.ts";
import { appFirst } from "../../utils/app-first.ts";
import { composeSlotClassName } from "../../utils/compose.tsx";
import { splitLive } from "../../utils/live.tsx";
import type { PartProps } from "../../utils/part-props.ts";
import type { Given } from "../../utils/given.ts";
import { BranchesContext } from "./context.ts";
import type { BranchesContextValue } from "./context.ts";
import { createControlled } from "./controlled.tsx";
import { createState } from "./create-state.ts";
import { createFooterActions } from "./footer-actions.ts";
import { BranchesFooter } from "./footer.tsx";
import { BranchesGraph } from "./graph.tsx";
import { BranchesHeader } from "./header.tsx";
import { DEFAULT_LABELS } from "./labels.ts";
import type { BranchesLabels, LabelOf } from "./labels.ts";
import { createPicture } from "./picture.tsx";

const SLOTS = branchesVariants();

/** What an app passes to `Branches`: its history, and what it can do with it. */
export interface BranchesRootProps extends PartProps<"div"> {
  /** The newest first, in the order they should stand. Keep the id of a commit that only changes. */
  commits: readonly BranchesCommit[];
  /** Name, last commit and colour. Leave merged ones in: they can be folded, and keep their colour. */
  branches: readonly BranchesBranch[];
  /** Name of the branch somebody is on. */
  current: string;
  /** Name of the branch the others are compared with. @default the first of `branches` */
  mainBranch?: string;
  /** Name of the repository, which stands in the header. */
  repository?: Content;
  /** Names of merged branches whose commits are put away: a value, an accessor or a two-way Signal. */
  folded?: Given<readonly string[]>;
  /** The branches that are put away at the start. @default [] */
  defaultFolded?: readonly string[];
  /** Called with all names each time a branch is put away or shown. */
  onFoldedChange?: (names: readonly string[]) => void;
  /** The commit that shows its actions, by id: a value, an accessor or a two-way Signal. */
  opened?: Given<string | null>;
  /** The commit that is open at the start. @default null */
  defaultOpened?: string | null;
  /** Called when another commit is opened, or with `null` when it closes. */
  onOpenedChange?: (id: string | null) => void;
  /** How much an open commit grows, in rows. More for actions of yours that need more room. @default 0.95 */
  openRows?: number | ((commit: BranchesCommit) => number);
  /** A name was pressed: somebody wants to be on that branch. */
  onSwitch?: (name: string) => void;
  /** A name was dragged onto another one, or the button or a key asked for it. Without it names cannot be dragged. */
  onMerge?: (from: string, into: string) => void;
  /** Somebody wants a new branch from this commit. */
  onBranch?: (commitId: string) => void;
  /** "Commit" was pressed on the main branch. */
  onCommit?: () => void;
  /** The branch should get what is new on the main one. */
  onCatchUp?: (name: string) => void;
  /** Gives up the merge that has stopped. */
  onCancelMerge?: (commitId: string) => void;
  /** The merge that has stopped can go on. */
  onResolveMerge?: (commitId: string) => void;
  /** Takes the last step back. Without it there is no Undo button. */
  onUndo?: () => void;
  /** Whether there is a step to take back. @default true */
  canUndo?: boolean;
  /** Everything can be read, and nothing asked for: while the app works, for example. */
  isDisabled?: boolean;
  /** Replaces our English words, all of them or some. */
  labels?: Partial<BranchesLabels>;
  /** The layout, from parts and elements of yours. @default Header, Graph and Footer */
  children?: Content;
}

const NO_NAMES: readonly string[] = [];
const ROOT_PROPS = [
  "branches",
  "canUndo",
  "children",
  "class",
  "commits",
  "current",
  "defaultFolded",
  "defaultOpened",
  "folded",
  "isDisabled",
  "labels",
  "mainBranch",
  "onBranch",
  "onCancelMerge",
  "onCatchUp",
  "onCommit",
  "onFoldedChange",
  "onKeyDown",
  "onMerge",
  "onOpenedChange",
  "onResolveMerge",
  "onSwitch",
  "onUndo",
  "openRows",
  "opened",
  "ref",
  "repository",
] as const;

/** Holds the picture of the history. The app does the work, this only asks for it. */
export const BranchesRoot = (props: BranchesRootProps): JSX.Element => {
  const [local, rest] = splitLive(props, ROOT_PROPS);
  const root = createRef<HTMLDivElement>();
  const picked = signal<BranchesPick | null>(null);
  const folded = createControlled(
    () => local.folded,
    untrack(() => local.defaultFolded ?? NO_NAMES),
  );
  const opened = createControlled(
    () => local.opened,
    untrack(() => local.defaultOpened ?? null),
  );
  /** Looks up a text: the one of the app, or ours. */
  const label: LabelOf = (key) => local.labels?.[key] ?? DEFAULT_LABELS[key];

  const picture = createPicture({
    props: local,
    root,
    folded: folded.value,
    opened: opened.value,
    onPick: (pick) => picked.set(pick),
  });
  const { attach, view } = picture;
  /** Shows the picture again, also when the graph is switched off: an open choice ends then. */
  const showPicture = (): void => {
    void local.isDisabled;
    picture.show(view());
  };
  clientEffect(showPicture, { when: "interaction" });
  onCleanup(picture.destroy);

  const state = createState({ props: local, picture, folded, opened, picked, label });
  const context: BranchesContextValue = {
    state,
    view,
    attach,
    repository: () => local.repository,
    isDisabled: () => !!local.isDisabled,
    label,
    locale: useLocale().locale,
    buttons: createFooterActions({ props: local, view, state, label }),
    hasBranch: () => !!local.onBranch,
    hasUndo: () => !!local.onUndo,
    wasOpened: picture.wasOpened,
  };
  return (
    <div
      data-slot="branches"
      {...rest}
      ref={(element) => {
        bindRef(element, root as never);
        bindRef(element, local.ref as never);
      }}
      class={composeSlotClassName(SLOTS.base, local.class)}
      data-branches=""
      data-disabled={local.isDisabled ? "true" : undefined}
      onKeyDown={(event) => {
        if (appFirst(local.onKeyDown, event)) attach()?.key(event);
      }}
    >
      <Provider token={BranchesContext} value={context}>
        {local.children ?? (
          <>
            <BranchesHeader />
            <BranchesGraph />
            <BranchesFooter />
          </>
        )}
      </Provider>
    </div>
  );
};
