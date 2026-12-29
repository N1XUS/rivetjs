// What is chosen in a field with several options: tags in one line (`ComboBox.Tags`, bare `Select.Value` / `Autocomplete.Value`), own tags
// and counters, Backspace, the list with nothing but what is chosen. Folding and motion need a real browser: `libs/cdk/tests/fold-motion`.
import { afterEach, describe, expect, it } from "vitest";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { ComboBox, useSelectedTag } = await import("../src/components/combo-box/index.ts");
const { Input } = await import("../src/components/input/index.ts");
const { Label } = await import("../src/components/label/index.ts");
const { ListBox } = await import("../src/components/list-box/index.ts");
const { Select } = await import("../src/components/select/index.ts");

const W = window as unknown as {
  PointerEvent: typeof PointerEvent;
  MouseEvent: typeof MouseEvent;
  KeyboardEvent: typeof KeyboardEvent;
  InputEvent: typeof InputEvent;
};
const flush = (): Promise<void> => new Promise((done) => setTimeout(done, 20));
async function press(element: Element): Promise<void> {
  const how = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1 };
  element.dispatchEvent(new W.PointerEvent("pointerdown", how));
  element.dispatchEvent(new W.PointerEvent("pointerup", how));
  element.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, detail: 1 }));
  await flush();
}
const all = (selector: string): HTMLElement[] => [...document.querySelectorAll<HTMLElement>(selector)];
const tags = (): string[] => all("[data-fold-tag]").map((tag) => tag.textContent!);
const counts = (): string[] => all("[data-fold-count]").map((count) => count.textContent!);
const options = (): string[] => all("[role=option]").map((option) => option.textContent!);
const input = (): HTMLInputElement => document.querySelector("input[role=combobox]")!;
async function keyOn(element: Element, name: string, more: KeyboardEventInit = {}): Promise<void> {
  element.dispatchEvent(new W.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true, ...more }));
  await flush();
}
const key = (name: string, more?: KeyboardEventInit): Promise<void> => keyOn(input(), name, more);

const marked = (): string[] => all("[data-fold-tag] [data-marked]").map((tag) => tag.textContent!);
/** Gives the row sizes in which only the newest `count` tags stand in the line. */
function foldAllBut(count: number): void {
  const items = all("[data-fold-item]");
  items.forEach((item, index) => {
    const top = index >= items.length - count ? 0 : 40;
    item.getBoundingClientRect = () => ({ top, bottom: top + 20 }) as DOMRect;
  });
  const row = all("[data-fold]")[0]!;
  const line = row.closest<HTMLElement>(".combo-box__input-group") ?? row;
  line.getBoundingClientRect = () => ({ top: 0, bottom: 20 }) as DOMRect;
  // `display: contents` in a ComboBox: the row has no box of its own.
  if (line !== row) row.getClientRects = () => [] as unknown as DOMRectList;
}

const PETS = ["Cat", "Dog", "Panda", "Snake"];
const pets = () =>
  PETS.map((name) => (
    <ListBox.Item id={name.toLowerCase()} textValue={name}>
      {name}
    </ListBox.Item>
  ));

let mounted: { unmount(): void } | undefined;
afterEach(async () => {
  mounted?.unmount();
  mounted = undefined;
  await flush();
  document.body.innerHTML = "";
});

interface PetsProps {
  /** What stands in the field before the input. */
  children?: () => unknown;
  /** Told about every change. */
  onChange?: (keys: unknown) => void;
  isDisabled?: boolean;
}

function show({ children = () => <ComboBox.Tags />, onChange, isDisabled }: PetsProps = {}): void {
  mounted = render(() => (
    <ComboBox defaultValue={["cat", "dog", "panda"]} isDisabled={isDisabled} onChange={onChange as never} selectionMode="multiple">
      <Label>Pets</Label>
      <ComboBox.InputGroup>
        {children() as never}
        <Input />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox>{pets()}</ListBox>
      </ComboBox.Popover>
    </ComboBox>
  )) as never;
}

describe("ComboBox.Tags", () => {
  it("shows every option as a tag, the oldest first, each with the counter for when it is folded", () => {
    show();
    expect(tags()).toEqual(["Cat", "Dog", "Panda"]);
    expect(counts()).toEqual(["+1", "+2", "+3"]);
    expect(document.querySelector("[data-slot=selected-tags]")!.getAttribute("role")).toBe("group");
  });

  it("the cross takes its option out and leaves the others in their elements", async () => {
    const said: unknown[] = [];
    show({ onChange: (keys) => said.push(keys) });
    const panda = all("[data-fold-item]")[2];
    const cross = all("[data-slot=selected-tag-remove]")[0]!;
    expect(cross.getAttribute("aria-label")).toContain("Cat");
    await press(cross);
    expect(tags()).toEqual(["Dog", "Panda"]);
    expect(said).toEqual([["dog", "panda"]]);
    expect(all("[data-fold-item]")[1]).toBe(panda);
  });

  it("Backspace marks the newest one, the second takes it out, another key lets it be", async () => {
    show();
    input().focus();
    await key("Backspace");
    expect(all("[data-marked]").map((tag) => tag.textContent)).toEqual(["Panda"]);
    await key("ArrowDown");
    expect(all("[data-marked]")).toEqual([]);
    await key("Backspace");
    await key("Backspace", { repeat: true });
    expect(tags()).toHaveLength(3);
    await key("Backspace");
    expect(tags()).toEqual(["Cat", "Dog"]);
  });

  it("the arrows walk over the tags; the marked one goes, the next newer one takes the mark", async () => {
    show();
    input().focus();
    await key("ArrowLeft");
    await key("ArrowLeft");
    expect(marked()).toEqual(["Dog"]);
    await key("Delete");
    expect([tags(), marked()]).toEqual([["Cat", "Panda"], ["Panda"]]);
    await key("ArrowRight");
    expect(marked()).toEqual([]);
    await key("Delete");
    expect(tags()).toEqual(["Cat", "Panda"]);
  });

  it("words in front of the caret keep the arrow and Backspace to themselves", async () => {
    show();
    input().focus();
    input().value = "do";
    input().dispatchEvent(new W.InputEvent("input", { bubbles: true }));
    await flush();
    input().setSelectionRange(1, 1);
    await key("ArrowLeft");
    await key("Backspace");
    expect([tags().length, marked()]).toEqual([3, []]);
    input().setSelectionRange(0, 0);
    await key("ArrowLeft");
    expect(marked()).toEqual(["Panda"]);
    await key("Escape");
    expect(marked()).toEqual([]);
  });

  it("the mark goes when the focus leaves the field", async () => {
    show();
    input().focus();
    await key("ArrowLeft");
    input().blur();
    await flush();
    expect(marked()).toEqual([]);
  });

  it("walks past the last tag with room to the counter, and Enter there opens what is chosen", async () => {
    show();
    foldAllBut(1);
    input().focus();
    await key("ArrowLeft");
    expect(marked()).toEqual(["Panda"]);
    await key("ArrowLeft");
    expect(marked()).toEqual([]);
    expect(all("[data-fold-count][data-marked]").length).toBeGreaterThan(0);
    await key("Enter");
    expect(options()).toEqual(["Cat", "Dog", "Panda"]);
    expect(all("[data-marked]")).toEqual([]);
  });

  it("a field that is off keeps its tags", async () => {
    show({ isDisabled: true });
    for (const cross of all("[data-slot=selected-tag-remove]")) await press(cross);
    expect(tags()).toHaveLength(3);
  });

  it("the counter opens the list with nothing but what is chosen; taken out rows stay until all are shown", async () => {
    show();
    await press(all("[data-fold-count]")[0]!);
    expect(options()).toEqual(["Cat", "Dog", "Panda"]);
    expect(document.activeElement).toBe(input());
    await press(all("[role=option]")[0]!);
    expect(tags()).toEqual(["Dog", "Panda"]);
    expect(options()).toEqual(["Cat", "Dog", "Panda"]);
    await press(all("[data-slot=selected-tags-title] button")[0]!);
    expect(options()).toEqual(PETS);
    expect(all("[data-slot=selected-tags-title]")).toEqual([]);
  });

  it("up from the first row, or Tab, goes to the button that shows all; the focus comes back", async () => {
    show();
    await press(all("[data-fold-count]")[0]!);
    const showAll = all("[data-slot=selected-tags-title] button")[0]!;
    await key("ArrowDown");
    await key("ArrowUp");
    expect(document.activeElement).toBe(input());
    await key("ArrowUp");
    expect(document.activeElement).toBe(showAll);
    expect(input().hasAttribute("data-focus-in-list")).toBe(true);
    await keyOn(showAll, "ArrowDown");
    expect(input().hasAttribute("data-focus-in-list")).toBe(false);
    expect(document.activeElement).toBe(input());
    await key("Tab");
    expect(document.activeElement).toBe(showAll);
    await keyOn(showAll, "Escape");
    expect([document.activeElement, options().length]).toEqual([input(), 3]);
    await key("Tab");
    showAll.click();
    await flush();
    expect([document.activeElement, options()]).toEqual([input(), PETS]);
  });

  it("own tags and an own counter, made of our parts and of components of the app", async () => {
    const Place = () => <b>{useSelectedTag().index() + 1}</b>;
    show({
      children: () => (
        <ComboBox.Tags
          labels={{ chosen: "Обрано", remove: (name) => `Прибрати ${name}` }}
          renderCount={(count) => (
            <ComboBox.TagsCount>
              {count.hidden()} of {count.total()}
            </ComboBox.TagsCount>
          )}
        >
          {(tag) => (
            <ComboBox.Tag class="mine">
              <Place />
              <i>{tag.text().toUpperCase()}</i>
              <ComboBox.TagRemove>remove</ComboBox.TagRemove>
            </ComboBox.Tag>
          )}
        </ComboBox.Tags>
      ),
    });
    expect(tags()).toEqual(["1CATremove", "2DOGremove", "3PANDAremove"]);
    expect(counts()).toEqual(["1 of 3", "2 of 3", "3 of 3"]);
    expect(all(".mine")).toHaveLength(3);
    const [cross] = all("[data-slot=selected-tag-remove]");
    expect(cross!.getAttribute("aria-label")).toBe("Прибрати Cat");
    await press(cross!);
    expect(tags()).toEqual(["1DOGremove", "2PANDAremove"]);
    expect(counts()).toEqual(["1 of 2", "2 of 2"]);
  });
});

describe("ComboBox, short form", () => {
  it("has the tags in the field too", () => {
    mounted = render(() => (
      <ComboBox defaultValue={["cat"]} label="Pets" selectionMode="multiple">
        {pets()}
      </ComboBox>
    )) as never;
    expect(tags()).toEqual(["Cat"]);
  });
});

describe("Select with several options", () => {
  const field = (value: readonly string[], body?: () => unknown): void => {
    mounted = render(() => (
      <Select defaultValue={value as never} placeholder="No pets" selectionMode="multiple">
        <Label>Pets</Label>
        <Select.Trigger>
          {body ? <Select.Value>{body() as never}</Select.Value> : <Select.Value />}
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox selectionMode="multiple">{pets()}</ListBox>
        </Select.Popover>
      </Select>
    )) as never;
  };

  it("a bare Value shows tags without crosses, or the placeholder", async () => {
    field([]);
    expect(document.querySelector("[data-slot=select-value]")!.textContent).toBe("No pets");
    await press(document.querySelector("[data-slot=select-trigger]")!);
    await press(all("[role=option]")[1]!);
    expect(tags()).toEqual(["Dog"]);
    expect(all("[data-slot=selected-tag-remove]")).toEqual([]);
    await press(all("[role=option]")[1]!);
    expect(document.querySelector("[data-slot=select-value]")!.textContent).toBe("No pets");
  });

  it("a press on the counter opens the list with what is chosen, the next opening shows all", async () => {
    field(["cat", "snake"]);
    await press(all("[data-fold-count]")[0]!);
    expect(options()).toEqual(["Cat", "Snake"]);
    const showAll = all("[data-slot=selected-tags-title] button")[0]!;
    await keyOn(document.activeElement!, "Tab");
    expect(document.activeElement).toBe(showAll);
    showAll.click();
    await flush();
    expect(options()).toEqual(PETS);
    expect(document.activeElement!.closest("[role=listbox]")).not.toBeNull();
  });

  it("the closed trigger takes tags out by key and opens what is chosen", async () => {
    field(["cat", "dog", "panda"]);
    const trigger = document.querySelector<HTMLElement>(".select__trigger")!;
    const on = async (name: string): Promise<void> => {
      trigger.dispatchEvent(new W.KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
      trigger.dispatchEvent(new W.KeyboardEvent("keyup", { key: name, bubbles: true, cancelable: true }));
      await flush();
    };
    trigger.focus();
    await on("Backspace");
    expect([tags().length, marked()]).toEqual([3, ["Panda"]]);
    await on("Backspace");
    expect(tags()).toEqual(["Cat", "Dog"]);
    foldAllBut(1);
    await on("ArrowLeft");
    await on("ArrowLeft");
    await on("Enter");
    expect(options()).toEqual(["Cat", "Dog"]);
  });

  it("Cmd / Ctrl + A chooses every option that is in the list and not disabled", async () => {
    const chosen: unknown[] = [];
    mounted = render(() => (
      <Select defaultValue={["cat"] as never} disabledKeys={["snake"]} selectionMode="multiple" onChange={(keys: unknown) => chosen.push(keys)}>
        <Label>Pets</Label>
        <Select.Trigger>
          <Select.Value />
        </Select.Trigger>
        <Select.Popover>
          <ListBox selectionMode="multiple">{pets()}</ListBox>
        </Select.Popover>
      </Select>
    )) as never;
    await press(document.querySelector("[data-slot=select-trigger]")!);
    const everything = options().length;
    for (const how of [{ metaKey: true }, { ctrlKey: true }]) await keyOn(document.activeElement!, "a", how);
    expect(all("[role=option][aria-selected=true]").length).toBe(everything - 1);
    expect(chosen).toHaveLength(1);
    expect(chosen[0]).not.toContain("snake");
  });

  it("own tags inside Value", () => {
    field(["cat", "snake"], () => (
      <Select.Tags>
        {(tag) => (
          <Select.Tag>
            {tag.key} <Select.TagText />
          </Select.Tag>
        )}
      </Select.Tags>
    ));
    expect(tags()).toEqual(["cat Cat", "snake Snake"]);
  });
});
