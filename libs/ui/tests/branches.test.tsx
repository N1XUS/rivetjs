// DOM suite of Branches: what it asks for, what it shows for the data it is given, own parts. No layout and no motion here: those are in
// libs/cdk/tests/branches.browser.test.tsx.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { signal } = await import("@rivetjs/reactivity");
const { render, flush } = await import("@rivetjs/runtime/testing");
const { Branches, useBranches, useBranchesCommit } = await import("../src/components/branches/index.ts");
type Commit = import("../src/components/branches/index.ts").BranchesCommit;
type Branch = import("../src/components/branches/index.ts").BranchesBranch;
type Props = import("../src/components/branches/index.ts").BranchesProps;

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const part = (container: ParentNode, slot: string) => container.querySelector<HTMLElement>(`[data-slot="branches-${slot}"]`)!;
const text = (element: Element | null) => (element?.textContent ?? "").replace(/\s+/g, " ").trim();
const names = (container: ParentNode) => [...container.querySelectorAll("[data-branches-name]")].map((name) => name.getAttribute("data-branches-name"));
const rows = (container: ParentNode) => [...container.querySelectorAll("[data-branches-rows] > li")].map((row) => row.getAttribute("data-branches-row"));
const name = (container: ParentNode, branch: string) => container.querySelector<HTMLButtonElement>(`[data-branches-rows] [data-branches-name="${branch}"]`)!;
const row = (container: ParentNode, id: string) => container.querySelector<HTMLElement>(`[data-branches-rows] > [data-branches-row="${id}"]`)!;

const COMMITS: Commit[] = [
  { id: "m2aaaaaaaa", title: "Fix the time zone", description: "Ola, 11:20", branch: "main", parents: ["m1"] },
  { id: "p1bbbbbbbb", title: "Add photos of the piers", description: "Mika, 10:05", branch: "photos", parents: ["m1"] },
  { id: "m1", title: "First version", branch: "main", parents: [] },
];
const BRANCHES: Branch[] = [
  { name: "main", tip: "m2aaaaaaaa" },
  { name: "photos", tip: "p1bbbbbbbb" },
];
const MERGED: Commit[] = [{ id: "x", title: "Merge photos", branch: "main", parents: ["m2aaaaaaaa", "p1bbbbbbbb"] }, ...COMMITS];

function mount(props: Partial<Props> = {}) {
  const commits = signal<readonly Commit[]>(props.commits ?? COMMITS);
  const branches = signal<readonly Branch[]>(props.branches ?? BRANCHES);
  const current = signal(props.current ?? "photos");
  const asked: string[] = [];
  const r = render(() => (
    <Branches
      repository="ferry-times"
      onBranch={(id) => asked.push(`branch ${id}`)}
      onCancelMerge={(id) => asked.push(`cancel ${id}`)}
      onCatchUp={(branch) => asked.push(`catch up ${branch}`)}
      onCommit={() => asked.push("commit")}
      onMerge={(from, into) => asked.push(`merge ${from} into ${into}`)}
      onResolveMerge={(id) => asked.push(`resolve ${id}`)}
      onSwitch={(to) => {
        asked.push(`switch ${to}`);
        current.set(to);
      }}
      onUndo={() => asked.push("undo")}
      {...props}
      branches={branches()}
      commits={commits()}
      current={current()}
    />
  ));
  return { container: r.container as HTMLElement, commits, branches, current, asked };
}
const press = async (element: HTMLElement) => {
  element.click();
  await settle();
};
const key = async (element: HTMLElement, value: string) => {
  element.dispatchEvent(
    new (window as unknown as { KeyboardEvent: typeof KeyboardEvent }).KeyboardEvent("keydown", { key: value, bubbles: true, cancelable: true }),
  );
  await settle();
};

test("branches: a pressed name is asked for, and everything that names the branch follows", async () => {
  const { asked, container } = mount();
  assert.equal(text(part(container, "current")), "on photos");
  assert.equal(name(container, "photos").getAttribute("aria-pressed"), "true");
  assert.equal(text(part(container, "status")), "1 ahead of main, 1 behind");
  assert.equal(text(part(container, "side-button")), "Catch up");
  await press(name(container, "main"));
  assert.deepEqual(asked, ["switch main"]);
  assert.equal(name(container, "photos").getAttribute("aria-pressed"), "false");
  assert.match(text(part(container, "current")), /main/);
  assert.match(text(part(container, "status")), /1 branch not merged yet/);
  // The one somebody is on already.
  await press(name(container, "main"));
  assert.deepEqual(asked, ["switch main"]);
});

test("branches: the two buttons ask for what they say", async () => {
  const { asked, container, current } = mount();
  await press(part(container, "side-button"));
  await press(part(container, "main-button"));
  current.set("main");
  await settle();
  await press(part(container, "side-button"));
  await press(part(container, "main-button"));
  await press(part(container, "undo"));
  assert.deepEqual(asked, ["catch up photos", "merge photos into main", "branch m2aaaaaaaa", "commit", "undo"]);
});

test("branches: a merge that stops: two other buttons, its reason, no other merge", async () => {
  const stopped: Commit = {
    id: "x",
    title: "Merging photos",
    description: "2 files differ",
    branch: "main",
    parents: ["m2aaaaaaaa", "p1bbbbbbbb"],
    state: "stopped",
  };
  const { asked, container } = mount({ commits: [stopped, ...COMMITS], branches: [{ name: "main", tip: "x" }, BRANCHES[1]!], current: "main" });
  assert.equal(text(part(container, "status")), "2 files differ between photos and main");
  assert.ok(part(container, "status").hasAttribute("data-stopped"));
  assert.equal(name(container, "photos") !== null, true);
  await press(part(container, "side-button"));
  await press(part(container, "main-button"));
  assert.deepEqual(asked, ["cancel x", "resolve x"]);
});

test("branches: a commit opens on press, one at a time, with its two actions", async () => {
  const { asked, container } = mount();
  const open = (id: string) => row(container, id).querySelector<HTMLElement>("[data-branches-press]")!;
  assert.equal(part(container, "actions"), null);
  await press(open("m2aaaaaaaa"));
  assert.equal(open("m2aaaaaaaa").getAttribute("aria-expanded"), "true");
  assert.equal(text(part(row(container, "m2aaaaaaaa"), "actions")), "Branch from herem2aaaaa");
  const copy = row(container, "m2aaaaaaaa").querySelector('[data-slot="copy-button"]')!;
  assert.ok(copy.classList.contains("branches__action") && copy.classList.contains("branches__id"));
  await press(part(container, "branch-here"));
  assert.deepEqual(asked, ["branch m2aaaaaaaa"]);
  await press(open("m1"));
  assert.equal(open("m2aaaaaaaa").getAttribute("aria-expanded"), "false");
  assert.ok(part(row(container, "m2aaaaaaaa"), "actions").hasAttribute("inert"));
  await press(open("m1"));
  assert.equal(open("m1").getAttribute("aria-expanded"), "false");
});

test("branches: a merged branch folds and unfolds; the app can hold both states", async () => {
  const folded = signal<readonly string[]>([]);
  const opened = signal<string | null>("m1");
  const seen: unknown[] = [];
  const { container } = mount({
    commits: MERGED,
    branches: [{ name: "main", tip: "x" }, BRANCHES[1]!],
    current: "main",
    folded,
    opened,
    onFoldedChange: (list) => seen.push(list),
    onOpenedChange: (id) => seen.push(id),
  });
  const fold = () => container.querySelector<HTMLElement>('[data-branches-rows] [data-branches-fold="photos"]')!;
  assert.deepEqual(names(container), ["main"]);
  assert.equal(fold().getAttribute("aria-label"), "Fold 1 commit of photos");
  await press(fold());
  assert.deepEqual(rows(container), ["x", "m2aaaaaaaa", "m1"]);
  assert.equal(fold().getAttribute("aria-expanded"), "false");
  assert.deepEqual(folded(), ["photos"]);
  folded.set([]);
  await settle();
  assert.deepEqual(rows(container), ["x", "m2aaaaaaaa", "p1bbbbbbbb", "m1"]);
  opened.set("x");
  await settle();
  assert.equal(row(container, "x").hasAttribute("data-open"), true);
  assert.equal(row(container, "m1").hasAttribute("data-open"), false);
  assert.deepEqual(seen, [["photos"]]);
});

test("branches: only the app changes a value it gives without a way back", async () => {
  const seen: unknown[] = [];
  const { container } = mount({ opened: null, onOpenedChange: (id) => seen.push(id) });
  await press(row(container, "m1").querySelector<HTMLElement>("[data-branches-press]")!);
  assert.deepEqual(seen, ["m1"]);
  assert.equal(row(container, "m1").hasAttribute("data-open"), false);
});

test("branches: merging with the keys: M, arrows, Enter; Escape gives up; a press on another name answers too", async () => {
  const { asked, container } = mount({
    commits: [{ id: "o1", title: "Keep the last search", branch: "offline", parents: ["m2aaaaaaaa"] }, ...COMMITS],
    branches: [...BRANCHES, { name: "offline", tip: "o1" }],
  });
  name(container, "photos").focus();
  await key(name(container, "photos"), "m");
  assert.match(text(part(container, "status")), /Merge photos into main\? Enter merges, Escape cancels/);
  await key(name(container, "photos"), "ArrowDown");
  assert.match(text(part(container, "status")), /Merge photos into offline\?/);
  await key(name(container, "photos"), "Escape");
  assert.deepEqual(asked, []);
  await key(name(container, "photos"), "m");
  await key(name(container, "photos"), "Enter");
  assert.deepEqual(asked, ["merge photos into main"]);
  await key(name(container, "photos"), "m");
  await press(name(container, "offline"));
  assert.deepEqual(asked, ["merge photos into main", "merge photos into offline"]);
});

test("branches: switched off while somebody chooses where to merge, the question goes", async () => {
  const isOff = signal(false);
  const { asked, container } = mount({
    get isDisabled() {
      return isOff();
    },
  });
  name(container, "photos").focus();
  await key(name(container, "photos"), "m");
  assert.match(text(part(container, "status")), /Merge photos into main\?/);
  isOff.set(true);
  await settle();
  assert.doesNotMatch(text(part(container, "status")), /Merge photos/);
  await key(name(container, "photos"), "Enter");
  assert.deepEqual(asked, []);
});

test("branches: the arrows go from commit to commit, one of them is a stop of the Tab key", async () => {
  const { container } = mount();
  const buttons = [...container.querySelectorAll<HTMLElement>("[data-branches-press]")];
  assert.deepEqual(
    buttons.map((button) => button.tabIndex),
    [0, -1, -1],
  );
  buttons[0]!.focus();
  await key(buttons[0]!, "ArrowDown");
  assert.equal(document.activeElement, buttons[1]);
  await key(buttons[1]!, "End");
  assert.equal(document.activeElement, buttons[2]);
  assert.deepEqual(
    buttons.map((button) => button.tabIndex),
    [-1, -1, 0],
  );
});

test("branches: disabled asks for nothing, reading goes on", async () => {
  const { asked, container } = mount({ isDisabled: true });
  assert.equal(name(container, "main").disabled, true);
  await press(name(container, "main"));
  await press(part(container, "main-button"));
  await key(name(container, "photos"), "m");
  assert.deepEqual(asked, []);
  await press(row(container, "m1").querySelector<HTMLElement>("[data-branches-press]")!);
  assert.equal(row(container, "m1").hasAttribute("data-open"), true);
});

test("branches: an empty branch has words, a new commit on top keeps the rows that stay", async () => {
  const empty: Commit = { id: "new", title: "", branch: "maps", parents: ["m2aaaaaaaa"], state: "empty" };
  const { branches, commits, container } = mount({ commits: [empty, ...COMMITS], branches: [...BRANCHES, { name: "maps", tip: "new" }], current: "maps" });
  assert.equal(text(part(row(container, "new"), "text")), "Nothing committed yetYour next commit goes here");
  assert.equal(text(part(container, "status")), "Same as main");
  assert.equal((part(container, "main-button") as HTMLButtonElement).disabled, true);
  const old = row(container, "m1");
  commits.set([{ id: "new", title: "Draw the map", branch: "maps", parents: ["m2aaaaaaaa"] }, ...COMMITS]);
  await settle();
  assert.match(text(part(row(container, "new"), "title")), /Draw the map/);
  assert.equal(row(container, "m1"), old);
  commits.set([{ id: "n2", title: "And colour it", branch: "maps", parents: ["new"] }, ...commits()]);
  branches.set(branches().map((each) => (each.name === "maps" ? { ...each, tip: "n2" } : each)));
  await settle();
  assert.deepEqual(rows(container), ["n2", "new", "m2aaaaaaaa", "p1bbbbbbbb", "m1"]);
  assert.equal(name(container, "maps").closest("li")!.getAttribute("data-branches-row"), "n2");
});

test("branches: own rows, own names, a piece in between; a button of an app keeps its press", async () => {
  const pressed: string[] = [];
  const Count = () => {
    const { ahead, behind, startMerge, status } = useBranches();
    return (
      <button data-own="count" onClick={() => startMerge("photos")}>
        {`${ahead()} / ${behind()} ${status()}`}
      </button>
    );
  };
  const Who = () => {
    const { commit, isCurrent } = useBranchesCommit();
    return <em>{`${commit().id} ${isCurrent()}`}</em>;
  };
  const current = signal("photos");
  const r = render(() => (
    <Branches branches={BRANCHES} commits={COMMITS} current={current()} onMerge={() => {}} onSwitch={(to) => current.set(to)}>
      <Count />
      <Branches.Graph>
        {(commit) => (
          <Branches.Commit class="mine" commit={commit()}>
            <Branches.Text>
              {({ title, defaultChildren }) => (
                <>
                  {defaultChildren()}
                  <button data-own="open" onClick={() => pressed.push(title())}>
                    Open
                  </button>
                  <Who />
                </>
              )}
            </Branches.Text>
            <Branches.Names>
              {(end) => <Branches.Name branch={end().branch}>{({ name: branch, isCurrent }) => <b>{`${branch}${isCurrent() ? "!" : ""}`}</b>}</Branches.Name>}
            </Branches.Names>
          </Branches.Commit>
        )}
      </Branches.Graph>
    </Branches>
  ));
  const container = r.container as HTMLElement;
  assert.equal(part(container, "header"), null);
  assert.equal(text(part(row(container, "p1bbbbbbbb"), "text")), "Add photos of the piersMika, 10:05Openp1bbbbbbbb true");
  assert.equal(text(name(container, "photos")), "photos!");
  await press(row(container, "m1").querySelector<HTMLElement>("[data-own=open]")!);
  assert.deepEqual(pressed, ["First version"]);
  assert.equal(row(container, "m1").hasAttribute("data-open"), false);
  await press(name(container, "main"));
  assert.equal(text(name(container, "photos")), "photos");
  assert.equal(text(name(container, "main")), "main!");
  await press(container.querySelector<HTMLElement>("[data-own=count]")!);
  assert.match(text(container.querySelector("[data-own=count]")), /Merge photos into main\?/);
});

test("branches: words of the app, and a hook outside says where it belongs", async () => {
  const { container } = mount({ labels: { on: "auf", catchUp: "Nachholen", distance: (main, ahead, behind) => `${ahead} vor ${main}, ${behind} zurück` } });
  assert.equal(text(part(container, "current")), "auf photos");
  assert.equal(text(part(container, "side-button")), "Nachholen");
  assert.equal(text(part(container, "status")), "1 vor main, 1 zurück");
  assert.throws(() => render(() => <Branches.Header />), /Branches\.Header outside Branches/);
});
