// DOM suite: what may happen in the middle of a keyboard move of `Kanban`, and keys on a board whose cards are also selectable.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";
import type { KanbanCardMove } from "../src/components/kanban/index.ts";

const window = installOverlayDom();
// happy-dom has none.
(globalThis as { CSS?: unknown }).CSS ??= { escape: (value: string) => value };
const { render, flush } = await import("@rivetjs/runtime/testing");
const { For } = await import("@rivetjs/runtime/dom");
const { Kanban, createKanban } = await import("../src/components/kanban/index.ts");
const { kanbanKey } = await import("../src/components/kanban/keyboard.ts");

type Task = { id: string; status: string };

const { KeyboardEvent } = window as unknown as { KeyboardEvent: typeof globalThis.KeyboardEvent };
const settled = () => new Promise((resolve) => setTimeout(resolve, 60));

function mount(options: { isSelectable?: boolean; onCardMove?: (move: KanbanCardMove, board: ReturnType<typeof createKanban<Task>>) => void } = {}) {
  const drops: KanbanCardMove[] = [];
  const picked: string[][] = [];
  let board!: ReturnType<typeof createKanban<Task>>;
  const Board = () => {
    board = createKanban<Task>({
      initialItems: [
        { id: "1", status: "todo" },
        { id: "2", status: "todo" },
        { id: "3", status: "done" },
      ],
      getKey: (task) => task.id,
      getColumn: (task) => task.status,
      setColumn: (task, status) => ({ ...task, status }),
    });
    return (
      <Kanban
        id="board"
        onCardMove={(move) => (options.onCardMove ? options.onCardMove(move, board) : board.onCardMove(move))}
        onCardDrop={(move) => drops.push(move)}
      >
        {["todo", "done"].map((column) => (
          <Kanban.CardList
            data={column}
            selectionMode={options.isSelectable ? "multiple" : undefined}
            onSelectionChange={(keys) => picked.push([...(keys as Set<string>)])}
          >
            <For each={() => board.itemsOf(column)} by={(task: Task) => task.id}>
              {(task: () => Task) => <Kanban.Card data={task().id} textValue={`Card ${task().id}`} />}
            </For>
          </Kanban.CardList>
        ))}
      </Kanban>
    );
  };
  const view = render(() => <Board />);
  document.body.append(view.container);
  const root = document.querySelector<HTMLElement>("#board")!;
  const card = (key: string) => root.querySelector<HTMLElement>(`[data-kanban-key="${key}"]`)!;
  const press = (key: string, name: string) => {
    const event = new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true });
    card(key).dispatchEvent(event);
    return event;
  };
  const order = () =>
    ["todo", "done"].map((column) =>
      board
        .itemsOf(column)
        .map((task) => task.id)
        .join(""),
    );
  const end = () => {
    view.unmount();
    (view.container as Element).remove();
  };
  return { board, root, card, press, order, drops, picked, end };
}

// First in the file: only then is the code for the keys not loaded yet.
test("kanban: keys pressed while the code for them loads run in their order", async () => {
  const { root, card, press, order, drops, end } = mount();
  card("1").focus();
  const events = [press("1", " "), press("1", "ArrowDown"), press("1", " ")];
  assert.deepEqual(
    events.map((event) => event.defaultPrevented),
    [true, true, true],
  );
  assert.equal(root.dataset.kanbanGrabbed, undefined);
  await settled();
  assert.deepEqual(order(), ["21", "3"]);
  assert.deepEqual(drops, [{ key: "1", column: "todo", index: 1, from: { column: "todo", index: 0 } }]);
  assert.equal(root.dataset.kanbanGrabbed, undefined);
  assert.equal(document.activeElement, card("1"));
  end();
});

test("kanban: a card that loses focus while it is picked up is dropped where it is", async () => {
  const { root, card, press, order, drops, end } = mount();
  const out = document.createElement("button");
  document.body.append(out);
  card("1").focus();
  press("1", "Enter");
  await settled();
  out.focus();
  assert.equal(root.dataset.kanbanGrabbed, undefined);
  assert.equal(card("1").hasAttribute("data-grabbed"), false);
  assert.deepEqual(drops, []);
  card("1").focus();
  press("1", " ");
  press("1", "ArrowRight");
  await settled();
  assert.deepEqual([order(), drops], [["2", "13"], []]);
  out.focus();
  assert.deepEqual(drops, [{ key: "1", column: "done", index: 0, from: { column: "todo", index: 0 } }]);
  assert.deepEqual([root.dataset.kanbanGrabbed, root.dataset.kanbanFrom], [undefined, undefined]);
  out.remove();
  end();
});

test("kanban: a board inside a card may hold a card with the same key", async () => {
  const { root, card, drops, end } = mount();
  card("2").insertAdjacentHTML("beforeend", '<div data-slot="kanban"><div><div data-slot="kanban-card" data-kanban-key="3"></div></div></div>');
  const outer = root.querySelector<HTMLElement>('[data-kanban-column="done"] [data-kanban-key="3"]')!;
  outer.focus();
  outer.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  await settled();
  assert.equal(outer.hasAttribute("data-grabbed"), true);
  const out = document.createElement("button");
  document.body.append(out);
  out.focus();
  assert.equal(outer.hasAttribute("data-grabbed"), false);
  assert.deepEqual(drops, []);
  out.remove();
  end();
});

test("kanban: a card the app takes away in the middle of a move leaves nothing picked up", async () => {
  const { root, card, press, order, drops, end } = mount({
    onCardMove: (move, board) => board.items.set(board.items().filter((task) => task.id !== move.key)),
  });
  card("1").focus();
  press("1", " ");
  press("1", "ArrowRight");
  await settled();
  assert.deepEqual(order(), ["2", "3"]);
  assert.deepEqual([root.dataset.kanbanGrabbed, root.dataset.kanbanFrom, root.dataset.kanbanMoving], [undefined, undefined, undefined]);
  press("2", " ");
  await settled();
  assert.equal(root.dataset.kanbanGrabbed, "2");
  assert.deepEqual(drops, []);
  end();
});

test("kanban: an app that throws in onCardMove keeps the card picked up, and Escape still ends it", async () => {
  const { root, card, end } = mount();
  const refuse = () => {
    throw new Error("no");
  };
  card("1").focus();
  kanbanKey(root, card("1"), " ", refuse, undefined);
  assert.throws(() => kanbanKey(root, card("1"), "ArrowRight", refuse, undefined), /no/);
  assert.equal(root.dataset.kanbanMoving, "");
  await settled();
  assert.equal(root.dataset.kanbanMoving, undefined);
  assert.equal(card("1").hasAttribute("data-grabbed"), true);
  kanbanKey(root, card("1"), "Escape", refuse, undefined);
  assert.equal(root.dataset.kanbanGrabbed, undefined);
  assert.equal(card("1").hasAttribute("data-grabbed"), false);
  end();
});

test("kanban: on a selectable board Space selects and Enter picks up; keys of a picked-up card never select", async () => {
  const { root, card, press, order, picked, end } = mount({ isSelectable: true });
  card("1").focus();
  assert.equal(press("1", " ").defaultPrevented, true);
  await settled();
  assert.deepEqual(picked, [["1"]]);
  assert.equal(root.dataset.kanbanGrabbed, undefined);
  assert.equal(card("1").getAttribute("aria-selected"), "true");
  press("1", "Enter");
  await settled();
  assert.equal(root.dataset.kanbanGrabbed, "1");
  press("1", "ArrowRight");
  await settled();
  assert.deepEqual(order(), ["2", "13"]);
  press("1", " ");
  await settled();
  assert.equal(root.dataset.kanbanGrabbed, undefined);
  assert.deepEqual(picked, [["1"]]);
  // The card was the focused row of the list it left: that list has to be reachable with Tab again.
  await flush();
  assert.equal(root.querySelector<HTMLElement>("[data-kanban-column=todo]")!.tabIndex, 0);
  end();
});
