// Where everything of a picture of branches stands: rows, lanes, names, distances, the way of the ring.
import { expect, test } from "vitest";

import {
  branchesCurve,
  branchesDistance,
  branchesView,
  branchesWay,
  canMergeBranches,
  curvePath,
  stoppedMerge,
  type BranchesCommit,
  type BranchesPlan,
} from "../branches/index.tsx";
import { curvePoints, pointOnWay } from "../branches/curve.ts";

const commit = (id: string, branch: string, ...parents: string[]): BranchesCommit => ({ id, title: `Title ${id}`, branch, parents });
/** m3 and m2 on main, two commits of `photos` from m1, one of `offline` from m2. */
const open: BranchesPlan = {
  commits: [
    commit("m3", "main", "m2"),
    commit("o1", "offline", "m2"),
    commit("p2", "photos", "p1"),
    commit("m2", "main", "m1"),
    commit("p1", "photos", "m1"),
    commit("m1", "main"),
  ],
  branches: [
    { name: "main", tip: "m3" },
    { name: "photos", tip: "p2" },
    { name: "offline", tip: "o1" },
  ],
  current: "photos",
};
const merged: BranchesPlan = { ...open, commits: [commit("x", "main", "m3", "p2"), ...open.commits], current: "main" };
merged.branches = merged.branches.map((branch) => (branch.name === "main" ? { ...branch, tip: "x" } : branch));
const lanes = (plan: BranchesPlan): Record<string, number> => Object.fromEntries([...branchesView(plan).lines].map(([name, { lane }]) => [name, lane]));

test("branches: rows from the top, one lane per open branch, the main one first", () => {
  const view = branchesView(open);
  expect([...view.rows.keys()]).toEqual(["m3", "o1", "p2", "m2", "p1", "m1"]);
  expect([...view.places.values()].map(({ y }) => y)).toEqual([30, 74, 118, 162, 206, 250]);
  expect(lanes(open)).toEqual({ main: 0, photos: 1, offline: 2 });
  expect([view.places.get("m3")!.x, view.places.get("p1")!.x, view.places.get("o1")!.x]).toEqual([20, 40, 60]);
  expect([view.height, view.indent]).toEqual([284, 80]);
});

test("branches: a lane is used again as soon as it is free", () => {
  const plan: BranchesPlan = {
    commits: [commit("b", "second", "m2"), commit("m2", "main", "m1", "a"), commit("a", "first", "m1"), commit("m1", "main")],
    branches: [
      { name: "main", tip: "m2" },
      { name: "first", tip: "a" },
      { name: "second", tip: "b" },
    ],
    current: "main",
  };
  expect(lanes(plan)).toEqual({ main: 0, first: 1, second: 1 });
});

test("branches: names stand at the last commit of their branch, the main one last", () => {
  const plan = { ...open, branches: [...open.branches, { name: "alerts", tip: "m3" }] };
  expect(branchesView(plan).rows.get("m3")!.names).toEqual(["alerts", "main"]);
  expect(branchesView(plan).rows.get("p2")!.names).toEqual(["photos"]);
});

test("branches: the name of a merged branch goes, a button to fold it comes; not while somebody is on it", () => {
  const view = branchesView(merged);
  expect(view.lines.get("photos")).toMatchObject({ mergedBy: "x", count: 2, isFolded: false });
  expect(view.rows.get("x")).toMatchObject({ folds: ["photos"], names: ["main"] });
  expect(view.rows.get("p2")!.names).toEqual([]);
  expect(branchesView({ ...merged, current: "photos" }).rows.get("p2")!.names).toEqual(["photos"]);
});

test("branches: a folded one leaves the rows and keeps its commits in the merge", () => {
  const view = branchesView({ ...merged, folded: ["photos"] });
  expect([...view.rows.keys()]).toEqual(["x", "m3", "o1", "m2", "m1"]);
  expect(view.places.get("p1")).toMatchObject({ isHidden: true, x: view.places.get("x")!.x, y: view.places.get("x")!.y });
  expect(view.lines.get("offline")!.lane).toBe(1);
  // Open ones cannot be put away.
  expect(branchesView({ ...open, folded: ["photos"] }).rows.size).toBe(6);
});

test("branches: a branch takes along what was merged into it", () => {
  const plan: BranchesPlan = {
    commits: [
      commit("m2", "main", "m1", "a2"),
      commit("a2", "outer", "a1", "b1"),
      commit("b1", "inner", "a1"),
      commit("a1", "outer", "m1"),
      commit("m1", "main"),
    ],
    branches: [
      { name: "main", tip: "m2" },
      { name: "outer", tip: "a2" },
      { name: "inner", tip: "b1" },
    ],
    current: "main",
  };
  expect(branchesView(plan).rows.get("a2")!.folds).toEqual(["inner"]);
  const view = branchesView({ ...plan, folded: ["outer"] });
  expect([...view.rows.keys()]).toEqual(["m2", "m1"]);
  expect(view.rows.get("m2")!.folds).toEqual(["outer"]);
  expect(view.lines.get("outer")!.count).toBe(3);
});

test("branches: an open commit moves what is under it", () => {
  const closed = branchesView(open);
  const view = branchesView({ ...open, opened: "m3", openRows: 2 });
  expect(view.places.get("m3")!.y).toBe(closed.places.get("m3")!.y);
  expect(view.places.get("m1")!.y).toBe(closed.places.get("m1")!.y + 88);
  expect(view.rows.get("m3")).toMatchObject({ isOpen: true, size: 3 });
  expect(branchesView({ ...open, opened: "m3", openRows: ({ id }) => id.length }).rows.get("m3")!.size).toBe(3);
});

test("branches: a line runs on where the list ends", () => {
  const view = branchesView({ ...open, commits: open.commits.slice(0, 3) });
  const edge = view.edges.find(({ child }) => child === "p2")!;
  expect(view.places.get(edge.parent)).toEqual({ x: view.places.get("p2")!.x, y: view.height, isHidden: false });
});

test("branches: how far one is from another", () => {
  expect(branchesDistance(branchesView(open), "photos", "main")).toEqual({ ahead: 2, behind: 2 });
  expect(branchesDistance(branchesView(merged), "photos", "main")).toEqual({ ahead: 0, behind: 3 });
  const empty = { ...commit("new", "maps", "m3"), state: "empty" as const };
  const plan = { ...open, commits: [empty, ...open.commits], branches: [...open.branches, { name: "maps", tip: "new" }] };
  expect(branchesDistance(branchesView(plan), "maps", "main")).toEqual({ ahead: 0, behind: 0 });
});

test("branches: what can be merged", () => {
  const view = branchesView(open);
  expect(canMergeBranches(view, "photos", "main")).toBe(true);
  expect(canMergeBranches(view, "photos", "photos")).toBe(false);
  expect(canMergeBranches(branchesView(merged), "photos", "main")).toBe(false);
  const stopped = branchesView({ ...merged, commits: merged.commits.map((each) => (each.id === "x" ? { ...each, state: "stopped" as const } : each)) });
  expect(stoppedMerge(stopped)?.id).toBe("x");
  expect(canMergeBranches(stopped, "offline", "main")).toBe(false);
  // It is not merged before it is resolved.
  expect(stopped.lines.get("photos")!.mergedBy).toBeUndefined();
});

test("branches: the ring goes along the lines, the shortest way", () => {
  const { edges } = branchesView(open);
  const way = branchesWay(edges, "p2", "m3");
  expect(way.map(([edge, isBack]) => `${edge.child}>${edge.parent}${isBack ? " back" : ""}`)).toEqual(["p2>p1 back", "p1>m1 back", "m2>m1", "m3>m2"]);
  expect(branchesWay(edges, "p2", "p2")).toEqual([]);
  expect(branchesWay(edges, "p2", "nowhere")).toEqual([]);
});

test("branches: colours come in turn, own ones stay, a branch without data gets one too", () => {
  const plan = {
    ...open,
    commits: [commit("z", "lost", "m3"), ...open.commits],
    branches: open.branches.map((each) => (each.name === "photos" ? { ...each, color: "teal" } : each)),
  };
  expect([...branchesView(plan).lines.values()].map(({ color }) => color)).toEqual([
    "var(--branches-line-0)",
    "teal",
    "var(--branches-line-2)",
    "var(--branches-line-3)",
  ]);
});

test("branches: a curve leaves its commit upwards and a point on it is found by length", () => {
  const curve = branchesCurve([20, 100], [40, 12], false);
  expect(curvePath(curve)).toMatch(/^M20(\.0+)? 100(\.0+)?/);
  const points = curvePoints(curve);
  expect(points[0]).toEqual([20, 100]);
  expect(points.at(-1)).toEqual([40, 12]);
  expect(pointOnWay(points, 0)).toEqual([20, 100]);
  expect(pointOnWay(points, 1)).toEqual([40, 12]);
  const middle = pointOnWay(points, 0.5);
  expect(middle[1]).toBeGreaterThan(12);
  expect(middle[1]).toBeLessThan(100);
});

test("branches: nothing, one commit, parents that go in a circle", () => {
  expect(branchesView({ commits: [], branches: [], current: "" }).rows.size).toBe(0);
  expect(branchesView({ commits: [commit("a", "main")], branches: [{ name: "main", tip: "a" }], current: "main" }).edges).toEqual([]);
  const plan: BranchesPlan = {
    commits: [commit("a", "main", "b", "c"), commit("c", "x", "a", "b"), commit("b", "main", "c")],
    branches: [
      { name: "main", tip: "a" },
      { name: "x", tip: "c" },
    ],
    current: "main",
    folded: ["x"],
  };
  expect(branchesView(plan).places.size).toBe(3);
  expect(branchesDistance(branchesView(plan), "x", "main")).toEqual({ ahead: 0, behind: 0 });
});
