// DOM suite: opening and selecting, own parts, the hook, handlers of the app. No layout here: sweeping, pinching and the arrow keys are
// covered by libs/cdk/tests/select-grid.browser.test.tsx.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { SelectGrid, useSelectGrid } = await import("../src/components/select-grid/index.ts");

afterEach(() => vi.useRealTimers());

const itemOf = (container: ParentNode, id: string) => container.querySelector<HTMLButtonElement>(`[data-key="${id}"]`)!;
const pressed = (container: ParentNode) =>
  [...container.querySelectorAll<HTMLElement>("[data-select-item]")]
    .filter((item) => item.getAttribute("aria-pressed") === "true")
    .map((item) => item.dataset.key);

test("select grid: onAction opens while nothing is selected, then a click selects", async () => {
  const opened: string[] = [];
  const keys = signal<ReadonlySet<string>>(new Set());
  const r = render(() => (
    <SelectGrid aria-label="Photos" selectedKeys={keys} onAction={(id) => opened.push(id)}>
      <SelectGrid.Item id="a">A</SelectGrid.Item>
      <SelectGrid.Item id="b">B</SelectGrid.Item>
    </SelectGrid>
  ));
  itemOf(r.container, "a").click();
  await flush();
  assert.deepEqual([opened, pressed(r.container)], [["a"], []]);
  keys.set(new Set(["b"]));
  await flush();
  itemOf(r.container, "a").click();
  await flush();
  assert.deepEqual([opened, pressed(r.container)], [["a"], ["a", "b"]]);
});

test("select grid: a function draws the item and follows the place in the selection", async () => {
  const r = render(() => (
    <SelectGrid aria-label="Photos" defaultSelectedKeys={["b"]}>
      {["a", "b"].map((id) => (
        <SelectGrid.Item id={id} isDisabled={false}>
          {(item) => (
            <>
              <SelectGrid.Media>{id}</SelectGrid.Media>
              <SelectGrid.Check>{item.isSelected() ? item.position() + 1 : ""}</SelectGrid.Check>
            </>
          )}
        </SelectGrid.Item>
      ))}
    </SelectGrid>
  ));
  const checks = () => [...r.container.querySelectorAll("[data-slot='select-grid-check']")].map((check) => check.textContent);
  assert.deepEqual(checks(), ["", "1"]);
  itemOf(r.container, "a").click();
  await flush();
  assert.deepEqual(checks(), ["2", "1"]);
  itemOf(r.container, "b").click();
  await flush();
  assert.deepEqual(checks(), ["1", ""]);
  assert.equal(r.container.querySelectorAll("svg").length, 0);
});

test("select grid: useSelectGrid drives the grid from a part of the app, inside its limits", async () => {
  let grid!: ReturnType<typeof useSelectGrid>;
  const Bar = () => {
    grid = useSelectGrid();
    return <p id="bar">{`${grid.selectedKeys().size} of ${grid.columns()}`}</p>;
  };
  const r = render(() => (
    <SelectGrid aria-label="Photos" maxColumns={5}>
      <Bar />
      <SelectGrid.Item id="a">A</SelectGrid.Item>
      <SelectGrid.Item id="b">B</SelectGrid.Item>
      <SelectGrid.Item id="c" isDisabled>
        C
      </SelectGrid.Item>
    </SelectGrid>
  ));
  const said = async () => (await flush(), r.container.querySelector("#bar")!.textContent);
  assert.equal(await said(), "0 of 4");
  grid.toggle("b");
  assert.equal(await said(), "1 of 4");
  grid.selectAll();
  assert.equal(await said(), "2 of 4");
  assert.deepEqual(pressed(r.container), ["a", "b"]);
  grid.clear();
  grid.setColumns(9);
  assert.equal(await said(), "0 of 5");
  assert.throws(() => render(() => <Bar />), /useSelectGrid\(\) outside SelectGrid/);
});

test("select grid: ref, style and handlers of the app", async () => {
  const seen: string[] = [];
  let root: HTMLElement | undefined;
  let item: HTMLElement | undefined;
  const r = render(() => (
    <SelectGrid aria-label="Photos" ref={(element: HTMLElement) => void (root = element)} style={{ color: "red" }}>
      <SelectGrid.Item id="a" ref={(element: HTMLElement) => void (item = element)} onClick={(event) => (seen.push("a"), event.preventDefault())}>
        A
      </SelectGrid.Item>
      <SelectGrid.Item id="b" onClick={() => seen.push("b")}>
        B
      </SelectGrid.Item>
    </SelectGrid>
  ));
  assert.ok(root?.matches("[data-select-grid]"));
  assert.equal(item?.dataset.key, "a");
  assert.equal(root!.style.color, "red");
  assert.equal(root!.style.getPropertyValue("--select-grid-columns"), "4");
  item!.click();
  itemOf(r.container, "b").click();
  await flush();
  assert.deepEqual([seen, pressed(r.container)], [["a", "b"], ["b"]]);
});
