// The rows of the cdk `Table` and `DataGrid`, plain and virtualized, moved by `@rivetjs/cdk/list-motion`: the seam between the lists that
// render the rows and the module that moves them.
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { signal } from "@rivetjs/reactivity";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { userEvent } from "@testing-library/user-event";

import { Button } from "../button/index.tsx";
import { Collection } from "../collections/components.tsx";
import { DataGrid, type DataGridColumn } from "../data-grid/index.tsx";
import { attachListMotion, type ListMotionController, type RowsChange } from "../list-motion/index.ts";
import { Cell, Column, Row, Table, TableBody, TableHeader } from "../table/index.tsx";
import { CollectionVirtualizer, TableLayout } from "../virtualizer/index.tsx";

interface Item {
  id: number;
  name: string;
  children?: Item[];
}
const many = (n: number): Item[] => Array.from({ length: n }, (_, i) => ({ id: i, name: `Row ${String(i).padStart(5, "0")}` }));
const columns: DataGridColumn<Item>[] = [{ id: "name", header: "Name", accessorKey: "name", allowsSorting: true }];

let motion: ListMotionController;
let changes: { from: number; to: number; same: boolean; isQuick: boolean | undefined }[] = [];
const before = (change: RowsChange): void => {
  changes.push({ from: [...change.from!].length, to: [...change.to!].length, same: change.from === change.to, isQuick: change.isQuick });
  motion.before(change);
};
beforeAll(() => {
  document.head.insertAdjacentHTML("beforeend", "<style>table{border-spacing:0}td{padding:0;height:40px}</style>");
});
afterEach(() => {
  motion?.destroy();
  cleanup();
  changes = [];
});

const mount = (fn: () => unknown): HTMLElement => {
  motion = attachListMotion();
  return render(fn as never).container as HTMLElement;
};
const settle = async (): Promise<void> => {
  flush();
  await Promise.resolve();
  document.getAnimations().forEach((animation) => animation.pause());
};
/** Bottom of a piece to the top of the next one, at a few moments. */
function expectTight(container: HTMLElement, rows: string): void {
  for (const ms of [0, 40, 90, 150, 220, 320]) {
    for (const animation of document.getAnimations()) animation.currentTime = ms;
    const all = [...container.querySelectorAll<HTMLElement>(`${rows}, [data-list-leaving='']`)]
      .map((el) => {
        // A row of a virtualized list is out of the flow: the box it leaves in has no height of its own.
        const seen = el.hasAttribute("data-list-leaving") ? [...el.querySelectorAll("*")].find((part) => getComputedStyle(part).visibility === "visible")! : el;
        const { top, bottom } = seen.getBoundingClientRect();
        return { top, bottom, text: el.textContent, isOpen: Number(getComputedStyle(el).opacity) > 0.9995 };
      })
      .filter((piece) => piece.bottom > piece.top && piece.top < 380 && piece.bottom > 0)
      .sort((a, b) => a.top + a.bottom - b.top - b.bottom);
    // A row that closes stays in the middle of its place: its lower edge is as far from the middle as its upper one.
    all.forEach((piece, i) => {
      if (piece.isOpen || !i) return;
      piece.bottom = piece.top + piece.bottom - all[i - 1]!.bottom;
      piece.top = all[i - 1]!.bottom;
    });
    all.forEach((piece, i) => i && expect(Math.abs(piece.top - all[i - 1]!.bottom), `${ms} ms, ${all[i - 1]!.text} / ${piece.text}`).toBeLessThan(1));
  }
}
const moving = (container: HTMLElement): HTMLElement[] =>
  [...container.querySelectorAll<HTMLElement>("tr[data-key], [data-rv-type=row]")].filter((row) => row.getAnimations().length);

describe("DataGrid", () => {
  for (const virtualized of [false, true]) {
    const name = virtualized ? "virtualized" : "plain";
    it(`${name}: a sort and a delete move the rows in view`, async () => {
      const user = userEvent.setup();
      const data = signal(many(virtualized ? 10_000 : 300));
      const container = mount(() => (
        <DataGrid aria-label="Many" data={data} columns={columns} virtualized={virtualized} rowHeight={40} height={400} beforeRowsChange={before} />
      ));
      await settle();
      expect(changes, "the first picture").toEqual([]);
      await user.click(container.querySelector("th")!);
      await user.click(container.querySelector("th")!);
      await settle();
      expect(moving(container).length).toBeGreaterThan(3);
      expect(moving(container).length).toBeLessThan(30);
      expect(changes.at(-1)).toMatchObject({ same: false, isQuick: false });
      motion.finish();
      const all = data();
      data.set(all.filter((item) => item.id !== all.length - 2 && item.id !== all.length - 3));
      await settle();
      expect(moving(container).length).toBeGreaterThan(3);
      expectTight(container, "tr[data-key]");
    });
  }

  it("a scroll of a virtualized grid at rest starts nothing", async () => {
    const container = mount(() => (
      <DataGrid aria-label="Many" data={many(10_000)} columns={columns} virtualized rowHeight={40} height={400} beforeRowsChange={before} />
    ));
    const scroller = container.querySelector<HTMLElement>(".rv-DataGrid-scroll")!;
    scroller.scrollTop = 4000;
    scroller.dispatchEvent(new Event("scroll"));
    await settle();
    expect(changes.every((change) => change.same)).toBe(true);
    expect(motion.isMoving).toBe(false);
  });

  it("a row somebody dropped is there at once", async () => {
    const user = userEvent.setup();
    const data = signal(many(5));
    const container = mount(() => (
      <DataGrid aria-label="Few" data={data} columns={columns} onReorder={(event) => data.set(event.items)} beforeRowsChange={before} />
    ));
    container.querySelector<HTMLElement>("[data-rv-drag-handle]")!.focus();
    await user.keyboard("{Enter}{ArrowDown}{ArrowDown}{Enter}");
    await settle();
    expect(changes.at(-1)).toMatchObject({ isQuick: true });
    expect(motion.isMoving).toBe(false);
  });
});

describe("Table", () => {
  const tree: Item[] = [
    { id: 1, name: "One", children: [2, 3, 4].map((id) => ({ id, name: `Child ${id}` })) },
    { id: 5, name: "Five" },
    { id: 6, name: "Six" },
  ];
  const row = (item: Item): unknown => (
    <Row id={item.id} textValue={item.name}>
      <Cell>
        <Button slot="chevron">Open {item.name}</Button>
      </Cell>
      <Collection items={item.children ?? []}>{row as never}</Collection>
    </Row>
  );

  it("a row that unfolds and folds again half way", async () => {
    const user = userEvent.setup();
    const container = mount(() => (
      <Table aria-label="Tree" treeColumn="name">
        <TableHeader>
          <Column id="name" isRowHeader>
            Name
          </Column>
        </TableHeader>
        <TableBody items={tree} beforeRowsChange={before}>
          {row as never}
        </TableBody>
      </Table>
    ));
    await user.click(container.querySelector("tbody button")!);
    await settle();
    expect(changes.at(-1)).toMatchObject({ from: 3, to: 6 });
    expectTight(container, "tbody[data-empty] tr[data-key], tbody:not([data-empty]) > tr[data-key]");
    document.getAnimations().forEach((animation) => (animation.currentTime = 80));
    await user.click(container.querySelector("tbody button")!);
    await settle();
    expect([...container.querySelectorAll("[data-list-leaving]")].map((box) => box.textContent)).toEqual(["Open Child 2", "Open Child 3", "Open Child 4"]);
    expect(container.querySelectorAll("tr[data-key]").length).toBe(3);
    expectTight(container, "tr[data-key]");
    motion.finish();
    expect(container.querySelector("[data-list-leaving]")).toBeNull();
  });

  it("virtualized: rows that are deleted", async () => {
    const data = signal(many(2000));
    const container = mount(() => (
      <CollectionVirtualizer layout={TableLayout} layoutOptions={{ rowHeight: 40, headingHeight: 40 }} initialSize={{ width: 300, height: 400 }}>
        <Table aria-label="Many" style={{ width: "300px", height: "400px", overflow: "auto" }}>
          <TableHeader>
            <Column id="name" isRowHeader>
              Name
            </Column>
          </TableHeader>
          <TableBody items={data} beforeRowsChange={before}>
            {(item: Item) => (
              <Row id={item.id}>
                <Cell>{item.name}</Cell>
              </Row>
            )}
          </TableBody>
        </Table>
      </CollectionVirtualizer>
    ));
    await settle();
    data.set(data().filter((item) => item.id !== 2 && item.id !== 4));
    await settle();
    expect(changes.at(-1)).toMatchObject({ to: 1998 });
    expect(moving(container).length).toBeGreaterThan(3);
    expect([...container.querySelectorAll("[data-list-leaving]")].map((box) => box.textContent)).toEqual(["Row 00002", "Row 00004"]);
    expectTight(container, "[data-rv-type=row]");
  });
});
