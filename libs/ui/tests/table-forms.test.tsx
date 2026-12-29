// `Table`: rows keep their elements when `items` change, a look and a motion that change later, the props of a root made of data, a
// table without script that has only the id of its name, no rows, a footer and wide cells.
import { afterEach, test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { Table } = await import("../src/components/table/index.ts");

const flush = () => new Promise((resolve) => setTimeout(resolve, 20));
const q = (selector: string) => document.querySelector<HTMLElement>(selector)!;
const qa = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const slot = (name: string) => q(`[data-slot="${name}"]`);
const texts = (selector: string) => qa(selector).map((el) => el.textContent);

let unmount: (() => void) | undefined;
const mount = async (fn: () => unknown) => {
  unmount = render(fn as never).unmount;
  await flush();
};
afterEach(() => {
  unmount?.();
  unmount = undefined;
  document.body.innerHTML = "";
});

const columns = [
  { id: "name", name: "Name", isRowHeader: true },
  { id: "role", name: "Role" },
];
const kate = { id: "1", name: "Kate", role: "CEO" };
const john = { id: "2", name: "John", role: "CTO" };
const sara = { id: "3", name: "Sara", role: "CMO" };

test("made of data: rows keep their elements when items are sorted, added and taken away", async () => {
  const items = signal([kate, john]);
  await mount(() => <Table aria-label="Team" columns={columns} items={items()} />);
  const row = (name: string) => qa('[data-slot="table-row"]').find((el) => el.textContent!.startsWith(name))!;
  const [first, second] = [row("Kate"), row("John")];
  items.set([john, kate, sara]);
  await flush();
  assert.deepEqual(texts('[data-slot="table-row"]'), ["JohnCTO", "KateCEO", "SaraCMO"]);
  assert.equal(row("Kate"), first);
  assert.equal(row("John"), second);
  items.set([sara, john]);
  await flush();
  assert.deepEqual(texts('[data-slot="table-row"]'), ["SaraCMO", "JohnCTO"]);
  assert.equal(row("John"), second);
});

test("look, class and motion can change later, on the same elements", async () => {
  const variant = signal<"primary" | "secondary">("primary");
  const isAnimated = signal(false);
  const name = signal("one");
  await mount(() => <Table aria-label="Team" class={name()} columns={columns} isAnimated={isAnimated()} items={[kate]} variant={variant()} />);
  const root = slot("table");
  const body = slot("table-body");
  assert.equal(root.className, "table-root table-root--primary one");
  assert.equal(body.hasAttribute("data-list-motion"), false);
  variant.set("secondary");
  name.set("two");
  await flush();
  assert.equal(slot("table"), root);
  assert.equal(slot("table-body"), body);
  assert.equal(root.className, "table-root table-root--secondary two");
});

test("a root made of data: name and keys go to the table, all else stays on the root, the footer stands after the box", async () => {
  await mount(() => (
    <Table
      aria-describedby="about"
      aria-label="Team"
      columns={columns}
      data-mine="1"
      disabledKeys={["2"]}
      footer="2 people"
      id="team"
      items={[kate, john]}
      selectionMode="multiple"
    />
  ));
  const root = slot("table");
  assert.equal(root.id, "team");
  assert.equal(root.dataset.mine, "1");
  assert.equal(root.hasAttribute("aria-label"), false);
  assert.deepEqual(
    [...root.children].map((el) => (el as HTMLElement).dataset.slot),
    ["table-scroll-container", "table-footer"],
  );
  const grid = slot("table-content");
  assert.equal(grid.getAttribute("aria-label"), "Team");
  assert.equal(grid.getAttribute("aria-describedby"), "about");
  assert.equal(grid.getAttribute("aria-multiselectable"), "true");
  assert.deepEqual(
    qa('[data-slot="table-row"]').map((el) => el.getAttribute("aria-disabled")),
    [null, "true"],
  );
});

test("without script: the id of a name is enough, no items are no rows, cells count over a wide one", async () => {
  const native = { $native: 1 } as {};
  await mount(() => (
    <>
      <Table {...native} aria-labelledby="title" columns={columns} footer="Nobody" id="empty" />
      <Table {...native} aria-label="Wide">
        <Table.Header>
          <Table.Column>A</Table.Column>
          <Table.Column>B</Table.Column>
          <Table.Column isRowHeader>C</Table.Column>
        </Table.Header>
        <Table.Body>
          <Table.Row>
            <Table.Cell colSpan={2}>ab</Table.Cell>
            <Table.Cell class="last">c</Table.Cell>
          </Table.Row>
          <Table.Row>
            <Table.Cell>a</Table.Cell>
            <Table.Cell>b</Table.Cell>
            <Table.Cell>c</Table.Cell>
          </Table.Row>
        </Table.Body>
      </Table>
    </>
  ));
  const [empty, wide] = qa('[data-slot="table"]');
  assert.equal(empty!.id, "empty");
  assert.equal(empty!.hasAttribute("aria-labelledby"), false);
  assert.equal(empty!.querySelector("table")!.getAttribute("aria-labelledby"), "title");
  assert.equal(empty!.querySelectorAll("tbody tr").length, 0);
  assert.equal(empty!.querySelector('[data-slot="table-footer"]')!.textContent, "Nobody");
  assert.deepEqual(
    [...wide!.querySelectorAll("tbody tr")].map((row) => [...row.children].map((cell) => cell.tagName).join()),
    ["TD,TH", "TD,TD,TH"],
  );
  assert.equal(wide!.querySelector("tbody th")!.className, "table__cell last");
});
