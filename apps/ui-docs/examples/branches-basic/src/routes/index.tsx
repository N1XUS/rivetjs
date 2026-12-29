import { signal } from "@rivetjs/reactivity";
import { Branches } from "@rivetjs/ui/branches";

import { branchFrom, catchUp, commit, merge, START } from "../history.ts";
import type { History } from "../history.ts";

export const head = { title: "Branches: Usage" };

// #region demo
const MESSAGES = ["Round the corners of the map", "Ask before leaving a trip", "Tidy the settings page", "Test the ferry search"];
const NAMES = ["maps", "prices", "alerts"];

export function FerryTimes() {
  const history = signal<History>(START);
  const past = signal<readonly History[]>([]);
  const change = (next: History) => {
    past.set([...past(), history()]);
    history.set(next);
  };
  const newName = () => {
    const used = history().branches.length - START.branches.length;
    return `${NAMES[used % NAMES.length]}${used < NAMES.length ? "" : Math.floor(used / NAMES.length) + 1}`;
  };
  return (
    <Branches
      class="h-[calc(100dvh-2rem)] max-h-[640px] max-w-xl"
      branches={history().branches}
      canUndo={past().length > 0}
      commits={history().commits}
      current={history().current}
      repository="ferry-times"
      onBranch={(id) => change(branchFrom(history(), id, newName()))}
      onCatchUp={(name) => change(catchUp(history(), name))}
      onCommit={() => change(commit(history(), MESSAGES[past().length % MESSAGES.length]!))}
      onMerge={(from, into) => change(merge(history(), from, into))}
      onSwitch={(name) => history.set({ ...history(), current: name })}
      onUndo={() => {
        history.set(past().at(-1)!);
        past.set(past().slice(0, -1));
      }}
    />
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <FerryTimes />
    </div>
  );
}
