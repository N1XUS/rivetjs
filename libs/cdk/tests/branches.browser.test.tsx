// `attachBranches` in Chromium: rows, lines, names and the ring go from where they were seen, a name is dragged, and at rest nothing runs.
import { computed, signal, untrack } from "@rivetjs/reactivity";
import { For, ref } from "@rivetjs/runtime/dom";
import { render } from "@rivetjs/runtime/testing";
import { afterEach, describe, expect, it } from "vitest";
import { userEvent } from "vitest/browser";

import { attachBranches, branchesView, type BranchesCommit, type BranchesController, type BranchesPick, type BranchesPlan } from "../branches/index.tsx";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const commit = (id: string, branch: string, ...parents: string[]): BranchesCommit => ({ id, title: `Title ${id}`, branch, parents });
const START: BranchesPlan = {
  commits: [commit("m2", "main", "m1"), commit("p2", "photos", "p1"), commit("p1", "photos", "m1"), commit("m1", "main")],
  branches: [
    { name: "main", tip: "m2" },
    { name: "photos", tip: "p2" },
  ],
  current: "photos",
};
const tip = (plan: BranchesPlan, name: string, id: string) => plan.branches.map((branch) => (branch.name === name ? { ...branch, tip: id } : branch));
const withCommit = (plan: BranchesPlan): BranchesPlan => ({
  ...plan,
  commits: [commit("p3", "photos", "p2"), ...plan.commits],
  branches: tip(plan, "photos", "p3"),
});
const withMerge = (plan: BranchesPlan): BranchesPlan => ({
  ...plan,
  commits: [commit("x", "main", "m2", "p2"), ...plan.commits],
  branches: tip(plan, "main", "x"),
  current: "main",
});

let motion: BranchesController | undefined;
let host: HTMLElement | undefined;
afterEach(async () => {
  motion?.destroy();
  motion = undefined;
  host?.remove();
  await userEvent.unhover(document.body);
});

function mount(start: BranchesPlan = START, { dir = "ltr", height = "auto" } = {}) {
  const plan = signal(start);
  const merges: string[] = [];
  const picks: (BranchesPick | null)[] = [];
  const isOff = signal(false);
  let last = branchesView(start);
  let isDrawn = false;
  const Demo = () => {
    const root = ref<HTMLDivElement>();
    const attach = () =>
      (motion ??= attachBranches(root()!, {
        view: last,
        get isDisabled() {
          return isOff();
        },
        onMerge: (from, into) => merges.push(`${from} > ${into}`),
        onPick: (pick) => picks.push(pick),
      }));
    const view = computed(() => {
      const next = branchesView(plan());
      // The first run is the first picture: there is nothing to move from.
      if (isDrawn) untrack(attach)?.before(next);
      isDrawn = true;
      return (last = next);
    });
    return (
      <div ref={root} data-branches dir={dir as "ltr"} style={{ width: "400px", font: "15px/20px sans-serif" }} onKeyDown={(event) => attach()?.key(event)}>
        <div data-branches-graph style={{ position: "relative", height, "overflow-y": "auto" }} onPointerDown={(event) => attach()?.press(event)}>
          <div data-branches-sheet style={{ position: "relative", padding: "8px 0 12px" }}>
            <svg
              data-branches-lines
              viewBox={`0 ${-view().height} ${view().indent} ${view().height}`}
              style={{ position: "absolute", left: "0", bottom: "0", width: `${view().indent}px`, height: `${view().height}px`, overflow: "visible" }}
            >
              <g />
              <path />
              <g />
              <circle r="9" fill="none" />
            </svg>
            <div data-branches-rows>
              <For each={[...view().rows.keys()]} by={(id) => id}>
                {(id) => {
                  const row = () => view().rows.get(id())!;
                  return (
                    <div
                      data-branches-row={id()}
                      style={{ position: "relative", display: "flex", height: `${44 * (view().rows.get(id())?.size ?? 1)}px`, "padding-inline-start": "80px" }}
                    >
                      <span style={{ flex: "1" }}>
                        <button data-branches-press>
                          <span data-branches-title>{view().commits.get(id())?.title}</span>
                        </button>
                      </span>
                      <span data-branches-names>
                        <For each={view().rows.get(id())?.names ?? []} by={(name) => name}>
                          {(name) => (
                            <button data-branches-name={name()} style={{ width: "80px", height: "28px", "touch-action": "none" }}>
                              {name()}
                            </button>
                          )}
                        </For>
                        <For each={view().rows.get(id())?.folds ?? []} by={(name) => name}>
                          {(name) => <button data-branches-fold={name()}>{String(row().folds.length)}</button>}
                        </For>
                      </span>
                    </div>
                  );
                }}
              </For>
            </div>
          </div>
        </div>
      </div>
    );
  };
  const { container } = render(() => <Demo />);
  host = container as HTMLElement;
  document.body.append(host);
  const find = (selector: string) => host!.querySelector<HTMLElement>(selector)!;
  // The first change attaches it, with the picture of before.
  const change = async (next: BranchesPlan | ((plan: BranchesPlan) => BranchesPlan)) => {
    plan.set(typeof next === "function" ? next(plan()) : next);
    await Promise.resolve();
    motion!.refresh(last);
  };
  const wake = () => {
    motion ??= attachBranches(find("[data-branches]"), {
      view: last,
      get isDisabled() {
        return isOff();
      },
      onMerge: (from, into) => merges.push(`${from} > ${into}`),
      onPick: (pick) => picks.push(pick),
    });
    return motion!;
  };
  return {
    change,
    wake,
    find,
    merges,
    picks,
    isOff,
    title: (id: string) => find(`[data-branches-rows] > [data-branches-row="${id}"] [data-branches-press]`),
    name: (branch: string) => find(`[data-branches-rows] [data-branches-name="${branch}"]`),
    ring: () => find("svg > circle"),
  };
}
const top = (element: Element) => element.getBoundingClientRect().top;
const at = (circle: Element) => [Number(circle.getAttribute("cx")), Number(circle.getAttribute("cy"))] as const;
const styles = () =>
  [...host!.querySelectorAll<HTMLElement>("[data-branches-rows] [style]")].filter((element) => element.style.transform || element.style.opacity);

/** A pointer that goes from one element to another, in steps. */
async function pull(from: Element, to: { x: number; y: number }, { type = "mouse", steps = 6, isLeft = false } = {}) {
  const box = from.getBoundingClientRect();
  const [x, y] = [box.left + box.width / 2, box.top + box.height / 2];
  const send = (name: string, clientX: number, clientY: number, target: EventTarget = from) =>
    target.dispatchEvent(
      new PointerEvent(name, {
        bubbles: true,
        cancelable: true,
        pointerId: 7,
        pointerType: type,
        isPrimary: true,
        clientX,
        clientY,
        buttons: name === "pointerup" ? 0 : 1,
      }),
    );
  send("pointerdown", x, y);
  for (let i = 1; i <= steps; i++) {
    send("pointermove", x + ((to.x - x) * i) / steps, y + ((to.y - y) * i) / steps);
    await frame();
  }
  if (!isLeft) send("pointerup", to.x, to.y);
  return { up: () => send("pointerup", to.x, to.y), cancel: () => send("pointercancel", to.x, to.y) };
}
const middle = (element: Element) => {
  const box = element.getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
};

describe("branches", () => {
  it("draws the same picture at rest: a dot per commit, a line per parent, no styles left on the rows", async () => {
    const { find, wake, ring } = mount();
    wake();
    await sleep(60);
    expect(host!.querySelectorAll("[data-branches-dot]").length).toBe(4);
    expect(host!.querySelectorAll("[data-branches-edge]").length).toBe(3);
    expect(at(ring())).toEqual([40, 74 - 196]);
    expect(styles()).toEqual([]);
    expect(find("[data-branches-leaving]").children.length).toBe(0);
  });

  it("a new commit: rows start where they were, the dot grows out of its parent, and all of it comes to rest", async () => {
    const { change, find, name, ring, title } = mount();
    const before = top(title("p2"));
    await change(withCommit);
    // The page has moved it down by a row, and it is seen where it was.
    expect(Math.abs(top(title("p2")) - before)).toBeLessThan(2);
    const dot = [...host!.querySelectorAll("[data-branches-dot]")].at(-1)!;
    expect(Number(dot.getAttribute("r"))).toBeLessThan(1);
    expect(at(dot)[0]).toBe(40);
    await sleep(900);
    expect(top(title("p2")) - before).toBeCloseTo(44, 0);
    expect(styles()).toEqual([]);
    expect(dot.getAttribute("r")).toBe("5.00");
    expect(at(ring())).toEqual(at(dot));
    expect(name("photos").closest("[data-branches-row]")!.getAttribute("data-branches-row")).toBe("p3");
    expect(find("[data-branches-leaving]").children.length).toBe(0);
  });

  it("turned round halfway: nothing jumps", async () => {
    const { change, title } = mount();
    await change(withCommit);
    await sleep(110);
    const seen = top(title("p1"));
    await change(START);
    expect(Math.abs(top(title("p1")) - seen)).toBeLessThan(4);
    await sleep(900);
    expect(styles()).toEqual([]);
    expect(host!.querySelectorAll("[data-branches-dot]").length).toBe(4);
    expect(host!.querySelectorAll("[data-branches-edge]").length).toBe(3);
  });

  it("the ring goes along the lines to the other branch, not straight", async () => {
    const { change, ring } = mount();
    await change({ ...START, current: "main" });
    const seen: number[] = [];
    for (let i = 0; i < 60; i++) {
      seen.push(at(ring())[1]);
      await frame();
    }
    await sleep(400);
    // Down to the commit both have in common, then up.
    expect(Math.max(...seen)).toBeGreaterThan(162 - 196 - 12);
    expect(at(ring())).toEqual([20, 30 - 196]);
  });

  it("a merge: the line is drawn, the name goes into it, a button to fold comes", async () => {
    const { change, find } = mount({ ...START, current: "main" });
    await change(withMerge);
    const line = [...host!.querySelectorAll<SVGPathElement>("[data-branches-edge]")].find((path) => path.style.strokeDasharray);
    expect(line).toBeDefined();
    expect(find('[data-branches-leaving] [data-branches-name="photos"]')).not.toBeNull();
    await sleep(1100);
    expect(line!.style.strokeDasharray).toBe("");
    expect(find("[data-branches-leaving]").children.length).toBe(0);
    expect(find('[data-branches-fold="photos"]').style.transform).toBe("");
  });

  it("folded and unfolded: rows go and come, lines of the branch are not seen in between", async () => {
    const merged = withMerge(START);
    const { change } = mount(merged);
    const away = () => [...host!.querySelectorAll<SVGElement>("[data-branches-edge]")].filter((path) => path.style.visibility === "hidden").length;
    await change({ ...merged, folded: ["photos"] });
    // Also the straight piece between two of its commits goes with them.
    expect(away()).toBe(0);
    await sleep(900);
    expect(away()).toBeGreaterThan(0);
    const hidden = [...host!.querySelectorAll<SVGElement>("[data-branches-dot]")].filter((dot) => dot.style.visibility === "hidden");
    expect(hidden.length).toBe(2);
    expect(host!.querySelectorAll("[data-branches-rows] > *").length).toBe(3);
    await change(merged);
    await sleep(900);
    expect([...host!.querySelectorAll<SVGElement>("[data-branches-dot], [data-branches-edge]")].filter((piece) => piece.style.visibility === "hidden")).toEqual(
      [],
    );
    expect(styles()).toEqual([]);
  });

  it("a name dragged onto another one merges, once, and only over a target", async () => {
    const { merges, name } = mount();
    await pull(name("photos"), middle(name("main")));
    expect(merges).toEqual(["photos > main"]);
    await sleep(700);
    expect(styles()).toEqual([]);
    await pull(name("photos"), { x: 30, y: 1000 });
    expect(merges.length).toBe(1);
    await sleep(700);
    expect(styles()).toEqual([]);
    expect(host!.querySelector("[data-held], [data-drop], [data-dragging], [data-pale]")).toBeNull();
  });

  it("a first move that is already over another name drags the one that was pressed", async () => {
    const offline: BranchesPlan = {
      ...START,
      commits: [commit("o1", "offline", "m2"), ...START.commits],
      branches: [...START.branches, { name: "offline", tip: "o1" }],
    };
    const { merges, name } = mount(offline);
    const goal = middle(name("main"));
    const from = middle(name("photos"));
    const send = (type: string, target: Element, { x, y }: { x: number; y: number }) =>
      target.dispatchEvent(
        new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: "mouse", isPrimary: true, clientX: x, clientY: y, buttons: 1 }),
      );
    send("pointerdown", name("photos"), from);
    send("pointermove", name("main"), goal);
    send("pointerup", name("main"), goal);
    expect(merges).toEqual(["photos > main"]);
  });

  it("while it is dragged: the target is marked, others step back, Escape puts it back", async () => {
    const { find, merges, name } = mount();
    const held = await pull(name("photos"), middle(name("main")), { isLeft: true });
    expect(name("main").hasAttribute("data-drop")).toBe(true);
    expect(name("photos").hasAttribute("data-held")).toBe(true);
    expect(find("svg > path").hasAttribute("data-shown")).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
    held.up();
    expect(merges).toEqual([]);
    expect(host!.querySelector("[data-held], [data-drop], [data-shown]")).toBeNull();
  });

  it("less than 6 px is a press; a finger on a row, a stopped merge and a disabled one drag nothing", async () => {
    const { change, isOff, merges, name, title } = mount();
    const from = middle(name("photos"));
    const small = await pull(name("photos"), { x: from.x + 3, y: from.y + 3 }, { isLeft: true });
    expect(name("photos").hasAttribute("data-held")).toBe(false);
    small.up();
    await pull(title("p1"), middle(name("main")), { type: "touch" });
    isOff.set(true);
    await pull(name("photos"), middle(name("main")));
    isOff.set(false);
    const merged = withMerge(START);
    await change({ ...merged, commits: merged.commits.map((each) => (each.id === "x" ? { ...each, state: "stopped" } : each)) });
    await sleep(700);
    await pull(name("photos"), middle(name("main")));
    expect(merges).toEqual([]);
  });

  it("the picture changes under a held name: it stays in the hand and can still be let go on a target", async () => {
    const { change, merges, name } = mount();
    const held = await pull(name("photos"), { x: 200, y: 300 }, { isLeft: true });
    const seen = middle(name("photos"));
    await change((plan) => ({ ...plan, commits: [commit("m3", "main", "m2"), ...plan.commits], branches: tip(plan, "main", "m3") }));
    await sleep(500);
    const now = middle(name("photos"));
    expect(Math.abs(now.x - seen.x)).toBeLessThan(2);
    held.up();
    expect(merges).toEqual([]);
    await sleep(700);
    expect(styles()).toEqual([]);
  });

  it("right to left: the finger and the name go the same way", async () => {
    const { name } = mount(START, { dir: "rtl" });
    const from = middle(name("photos"));
    const held = await pull(name("photos"), { x: from.x + 60, y: from.y + 10 }, { isLeft: true });
    // The first of six steps begins the drag, so nothing jumps.
    expect(middle(name("photos")).x - from.x).toBeCloseTo(50, 0);
    held.up();
  });

  it("on a zoomed page the name stays under the finger", async () => {
    const { name } = mount();
    host!.style.zoom = "1.25";
    const from = middle(name("photos"));
    const held = await pull(name("photos"), { x: from.x - 60, y: from.y }, { isLeft: true });
    expect(middle(name("photos")).x - from.x).toBeCloseTo(-50, 0);
    held.up();
  });

  it("the list scrolls to a commit that was asked for here, and not to one from somebody else", async () => {
    const long: BranchesPlan = {
      commits: Array.from({ length: 60 }, (_, i) => commit(`c${60 - i}`, "main", ...(i < 59 ? [`c${59 - i}`] : []))),
      branches: [{ name: "main", tip: "c60" }],
      current: "main",
    };
    const next = (plan: BranchesPlan, id: string): BranchesPlan => ({
      ...plan,
      commits: [commit(id, "main", plan.commits[0]!.id), ...plan.commits],
      branches: [{ name: "main", tip: id }],
    });
    const { change, find, wake } = mount(long, { height: "300px" });
    const graph = find("[data-branches-graph]");
    graph.scrollTop = 900;
    wake();
    await change((plan) => next(plan, "theirs"));
    await sleep(500);
    expect(graph.scrollTop).toBe(900);
    motion!.follow();
    await change((plan) => next(plan, "ours"));
    await sleep(1200);
    expect(graph.scrollTop).toBeLessThan(12);
  });

  it("only rows near the window move, and at rest nothing is drawn", async () => {
    const long: BranchesPlan = {
      commits: Array.from({ length: 400 }, (_, i) => commit(`c${400 - i}`, "main", ...(i < 399 ? [`c${399 - i}`] : []))),
      branches: [{ name: "main", tip: "c400" }],
      current: "main",
    };
    const { change, wake, title } = mount(long, { height: "440px" });
    wake();
    await change((plan) => ({ ...plan, commits: [commit("new", "main", "c400"), ...plan.commits], branches: [{ name: "main", tip: "new" }] }));
    await frame();
    await frame();
    expect(styles().length).toBeLessThan(40);
    expect(title("c10").style.transform).toBe("");
    await sleep(1000);
    let writes = 0;
    const watch = new MutationObserver((list) => (writes += list.length));
    watch.observe(host!, { subtree: true, attributes: true, childList: true });
    await sleep(300);
    watch.disconnect();
    expect(writes).toBe(0);
  });

  it("destroyed: no listeners, no layer, and it can be attached again", async () => {
    const { find, wake, name, merges } = mount();
    const first = wake();
    first.destroy();
    expect(find("[data-branches-leaving]")).toBeNull();
    motion = undefined;
    expect(wake()).not.toBe(first);
    await pull(name("photos"), middle(name("main")));
    expect(merges).toEqual(["photos > main"]);
  });
});
