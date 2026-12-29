// Server-target suite: which tables, grids, lists and tag groups say that their rows can move (`data-list-motion`, tags: `data-wrap-motion`). The browser loads the code for it only
// where the mark is. A server does not know whether an expression will change: rows from data have it, whatever they are.
import { computed, signal } from "@rivetjs/reactivity";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { expect, test } from "vitest";
import { DataGrid, FileTree, ListBox, Table, Tag, TagGroup } from "../index.ts";

interface Item {
  id: string;
  name: string;
  children?: Item[];
}
const items: Item[] = [
  { id: "1", name: "Kate", children: [{ id: "3", name: "Mia" }] },
  { id: "2", name: "John" },
];
const columns = [{ id: "name", name: "Name", isRowHeader: true }];
const marks = async (fn: () => unknown): Promise<number> => (await renderToString(fn as never)).match(/data-(list|wrap)-motion/g)?.length ?? 0;

const row = (item: Item) => (
  <Table.Row id={item.id}>
    <Table.Cell>{item.name}</Table.Cell>
  </Table.Row>
);
const header = () => (
  <Table.Header>
    <Table.Column isRowHeader id="name">
      Name
    </Table.Column>
  </Table.Header>
);

test("Table: rows from `items` can move", async () => {
  const list = signal(items);
  const sorted = computed(() => [...list()].reverse());
  const compound = (props: { items: unknown; isAnimated?: boolean }) => (
    <Table isAnimated={props.isAnimated}>
      <Table.ScrollContainer>
        <Table.Content aria-label="Team">
          {header()}
          <Table.Body items={props.items as Item[]}>{row}</Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
  expect(await marks(() => compound({ items: sorted })), "accessor").toBe(1);
  expect(await marks(() => <Table aria-label="Team" columns={columns} items={sorted()} />), "auto form, live").toBe(1);
  expect(await marks(() => <Table aria-label="Team" columns={columns} items={sorted()} isAnimated={false} />), "turned off").toBe(0);
  expect(await marks(() => compound({ items: sorted, isAnimated: false })), "compound, turned off").toBe(0);
});

test("Table: rows written by hand move only when asked to", async () => {
  const written = (isAnimated?: boolean) => (
    <Table isAnimated={isAnimated}>
      <Table.ScrollContainer>
        <Table.Content aria-label="Team" selectionMode="single">
          {header()}
          <Table.Body>
            <Table.Row id="1">
              <Table.Cell>Kate</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
  expect(await marks(() => written()), "rows written by hand").toBe(0);
  expect(await marks(() => written(true)), "asked for").toBe(1);
});

test("DataGrid: moves unless turned off", async () => {
  const live = signal(items);
  const plain = [{ id: "name", header: "Name", accessorKey: "name" as const }];
  const sortable = [{ ...plain[0]!, allowsSorting: true }];
  expect(await marks(() => <DataGrid aria-label="Team" data={items} columns={plain} />), "plain").toBe(1);
  expect(await marks(() => <DataGrid aria-label="Team" data={items} columns={sortable} />), "sort").toBe(1);
  expect(await marks(() => <DataGrid aria-label="Team" data={live} columns={plain} />), "signal").toBe(1);
  expect(await marks(() => <DataGrid aria-label="Team" data={live()} columns={plain} />), "live").toBe(1);
  expect(await marks(() => <DataGrid aria-label="Team" data={items} columns={plain} getChildren={(item) => item.children} />), "tree").toBe(1);
  expect(await marks(() => <DataGrid aria-label="Team" data={live} columns={sortable} isAnimated={false} />), "turned off").toBe(0);
});

const option = (item: Item) => <ListBox.Item id={item.id}>{item.name}</ListBox.Item>;
const tag = (item: Item) => <Tag id={item.id}>{item.name}</Tag>;

test("ListBox: options of `items` in a stacked list", async () => {
  const list = signal(items);
  expect(await marks(() => <ListBox aria-label="Team" items={list}>{option}</ListBox>), "signal").toBe(1); // prettier-ignore
  expect(await marks(() => <ListBox aria-label="Team" items={list} isAnimated={false}>{option}</ListBox>), "turned off").toBe(0); // prettier-ignore
  expect(await marks(() => <ListBox aria-label="Team" items={list} layout="grid">{option}</ListBox>), "grid").toBe(0); // prettier-ignore
  const written = (isAnimated?: boolean) => (
    <ListBox aria-label="Team" isAnimated={isAnimated}>
      <ListBox.Item id="1">Kate</ListBox.Item>
    </ListBox>
  );
  expect(await marks(() => written()), "written by hand").toBe(0);
  expect(await marks(() => written(true)), "asked for").toBe(1);
});

test("TagGroup: tags of `items`", async () => {
  const list = signal(items);
  const group = (props: { isAnimated?: boolean }) => (
    <TagGroup aria-label="Team" isAnimated={props.isAnimated}>
      <TagGroup.List items={list}>{tag}</TagGroup.List>
    </TagGroup>
  );
  expect(await marks(() => group({}))).toBe(1);
  expect(await marks(() => group({ isAnimated: false })), "turned off").toBe(0);
  const written = () => (
    <TagGroup aria-label="Team">
      <TagGroup.List>
        <Tag id="1">Kate</Tag>
      </TagGroup.List>
    </TagGroup>
  );
  expect(await marks(written), "written by hand").toBe(0);
});

test("FileTree: folders open and fold, so its rows always can", async () => {
  const tree = (props: { isAnimated?: boolean; reduceMotion?: boolean }) => (
    <FileTree aria-label="Files" {...props}>
      <FileTree.Item id="src" title="src">
        <FileTree.Item id="index" title="index.ts" />
      </FileTree.Item>
    </FileTree>
  );
  expect(await marks(() => tree({}))).toBe(1);
  expect(await marks(() => tree({ isAnimated: false })), "turned off").toBe(0);
  expect(await marks(() => tree({ reduceMotion: true })), "no motion at all").toBe(0);
});
