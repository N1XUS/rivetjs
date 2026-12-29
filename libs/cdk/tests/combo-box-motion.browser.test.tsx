// The styled ComboBox and ColorPicker of `@rivetjs/ui` with panel motion. The panel of a combo box opens and closes while somebody types, and
// its list changes its height at the same time (list motion).
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, flush, render } from "@rivetjs/runtime/testing";
import { ColorPicker } from "../../ui/src/components/color-picker/index.ts";
import { ComboBox } from "../../ui/src/components/combo-box/index.ts";
import { Input } from "../../ui/src/components/input/index.ts";
import { ListBox } from "../../ui/src/components/list-box/index.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (condition: () => unknown) => {
  const end = performance.now() + 3000;
  while (!condition()) {
    if (performance.now() > end) throw new Error(`not in time: ${condition}`);
    await wait(5);
  }
};
const slot = (name: string) => document.querySelector<HTMLElement>(`[data-slot="${name}"]`)!;
const field = () => document.querySelector<HTMLInputElement>("[role=combobox]")!;
const options = () => [...document.querySelectorAll<HTMLElement>("[role=option]")].map((option) => option.textContent);
const isStill = (name: string) => {
  const panel = slot(name);
  return !!panel?.dataset.placement && !panel.dataset.entering && !panel.getAnimations({ subtree: true }).length;
};
const type = (text: string) => {
  field().value = text;
  field().dispatchEvent(new InputEvent("input", { bubbles: true, data: text.at(-1) ?? null, inputType: "insertText" }));
};
const key = (name: string) => field().dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true }));
const face = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return [left, top, width, height, getComputedStyle(element).opacity].join();
};

afterEach(async () => {
  cleanup();
  await flush();
  document.body.replaceChildren();
});
const start = async (content: () => unknown) => {
  document.body.insertAdjacentHTML(
    "beforeend",
    `<style>.combo-box__popover, .color-picker__popover { background: white; border-radius: 24px } .combo-box__input-group, .combo-box input { width: 240px; height: 36px }
      [role=listbox] { padding: 6px } [role=option] { display: block; height: 32px } .color-picker__trigger { width: 120px; height: 40px }</style>`,
  );
  render(() => <div style={{ position: "absolute", left: "60px", top: "40px" }}>{content() as never}</div>);
  await flush();
};

describe("a combo box", () => {
  const Animals = (props: { isAnimated?: boolean }) => (
    <ComboBox aria-label="Animal" {...props}>
      <ComboBox.InputGroup>
        <Input />
        <ComboBox.Trigger />
      </ComboBox.InputGroup>
      <ComboBox.Popover>
        <ListBox>
          <ComboBox.Item id="cat">Cat</ComboBox.Item>
          <ComboBox.Item id="camel">Camel</ComboBox.Item>
          <ComboBox.Item id="dog">Dog</ComboBox.Item>
        </ListBox>
      </ComboBox.Popover>
    </ComboBox>
  );

  it("opens out of the field while it is typed into, and every letter counts on the way", async () => {
    await start(() => <Animals />);
    field().focus();
    const before = face(field());
    type("c");
    await until(() => slot("combo-box-popover")?.dataset.motion === "true");
    type("ca");
    type("cam");
    await flush();
    expect(face(field())).toBe(before);
    expect(document.activeElement).toBe(field());
    await until(() => isStill("combo-box-popover"));
    await until(() => options().length === 1);
    expect(options()).toEqual(["Camel"]);
    // As high as what is left in it.
    const list = document.querySelector("[role=listbox]")!.getBoundingClientRect();
    expect(slot("combo-box-popover").getBoundingClientRect().bottom).toBeCloseTo(list.bottom, 0);
    key("ArrowDown");
    key("Enter");
    await flush();
    expect(field().value).toBe("Camel");
    await until(() => !slot("combo-box-popover"));
    expect(document.activeElement).toBe(field());
    expect(face(field())).toBe(before);
  });

  it("turns round when the letters come back while it closes", async () => {
    await start(() => <Animals />);
    field().focus();
    type("d");
    await until(() => isStill("combo-box-popover"));
    type("dx");
    await wait(40);
    type("d");
    await wait(20);
    await until(() => isStill("combo-box-popover"));
    expect(options()).toContain("Dog");
    const { height } = slot("combo-box-popover").getBoundingClientRect();
    expect(height).toBeGreaterThan(40);
    expect(slot("combo-box-popover").inert).toBe(false);
  });

  it("has no motion of the panel with `isAnimated={false}`", async () => {
    await start(() => <Animals isAnimated={false} />);
    field().focus();
    type("c");
    await until(() => slot("combo-box-popover")?.dataset.placement);
    expect(slot("combo-box-popover").dataset.motion).toBeUndefined();
  });
});

it("a colour picker opens out of its button, which stays as it is", async () => {
  await start(() => (
    <ColorPicker defaultValue="#0485F7">
      <ColorPicker.Trigger aria-label="Colour" />
      <ColorPicker.Popover>
        <p style={{ width: "200px", height: "120px", margin: "0" }}>Colours</p>
      </ColorPicker.Popover>
    </ColorPicker>
  ));
  const button = slot("color-picker-trigger");
  const before = face(button);
  button.focus();
  button.click();
  await until(() => slot("color-picker-popover")?.getAnimations({ subtree: true }).length);
  expect(slot("color-picker-popover").dataset.motion).toBe("true");
  expect(face(button)).toBe(before);
  await until(() => isStill("color-picker-popover"));
  expect(slot("color-picker-popover").getBoundingClientRect().left).toBeCloseTo(button.getBoundingClientRect().left, 0);
  document.activeElement!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));
  await until(() => document.activeElement === button);
  await until(() => !slot("color-picker-popover"));
});
