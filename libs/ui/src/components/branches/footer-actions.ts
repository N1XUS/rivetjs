import type { BranchesView } from "@rivetjs/cdk/branches";

import type { LabelOf } from "./labels.ts";
import type { BranchesRootProps } from "./root.tsx";
import type { BranchesState } from "./types.ts";

/** What a button in the footer says and does right now. */
export interface FooterAction {
  /** What stands on the button. */
  words: string;
  /** Whether there is nothing to do, or nobody to do it. */
  isDisabled: boolean;
  /** Asks the app for what the button says. */
  run: () => void;
}

/** The two buttons, which follow the branch somebody is on. */
export interface FooterActions {
  /** "Commit", "Merge into main" or "Resolve". */
  main: () => FooterAction;
  /** "New branch", "Catch up" or "Cancel". */
  side: () => FooterAction;
}

/** Where the actions come from: the app, the picture and the state. */
interface ActionSources {
  /** The live props of the root, whose handlers decide what can be done. */
  props: BranchesRootProps;
  /** The picture that is shown, for the branches in it. */
  view: () => BranchesView;
  /** State and actions, which the buttons call. */
  state: BranchesState;
  /** Looks up a text: the one of the app, or ours. */
  label: LabelOf;
}

/** Decides what the two buttons are for: a stopped merge first, then the branch. */
export function createFooterActions({ props, view, state, label }: ActionSources): FooterActions {
  /** Tells whether nobody would hear: the app is busy, or gave no handler. */
  const isUnheard = (handler: unknown): boolean => !!props.isDisabled || !handler;
  /** Tells whether somebody is on the main branch. */
  const isOnMain = (): boolean => view().current === view().main;

  const actions: FooterActions = {
    main() {
      if (state.stopped()) return actionOf(label("resolve"), isUnheard(props.onResolveMerge), state.resolve);
      if (isOnMain()) return actionOf(label("commit"), isUnheard(props.onCommit), state.commit);
      const { current, main } = view();
      const isDisabled = isUnheard(props.onMerge) || !state.ahead();
      return actionOf(label("merge")(main), isDisabled, () => state.merge(current, main));
    },
    side() {
      if (state.stopped()) return actionOf(label("cancel"), isUnheard(props.onCancelMerge), state.cancel);
      if (!isOnMain())
        return actionOf(label("catchUp"), isUnheard(props.onCatchUp) || !state.behind(), state.catchUp);
      const { lines, main } = view();
      const tip = lines.get(main)?.tip;
      const isDisabled = isUnheard(props.onBranch) || tip === undefined;
      return actionOf(label("newBranch"), isDisabled, () => state.branchFrom(tip!));
    },
  };
  return actions;
}

/** Puts together what one button says and does. */
const actionOf = (words: string, isDisabled: boolean, run: () => void): FooterAction => ({
  words,
  isDisabled,
  run,
});
