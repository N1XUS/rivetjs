// DOM-target suite: `NumberStepper` (Rivet addition; feature set inspired by HeroUI Pro's public docs, independent
// implementation) on happy-dom: compound statics + variants, presses step the value (two-way signal + onChange), bounds disable
// the buttons, a signal write updates the display (one text; happy-dom has no animations, so it changes at once), `format`, words
// for values, a stepper that is its plus button alone at zero, live size. Typing / keyboard / focus-visible run in Chromium (tests-components `pro-forms.test.ts`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

installDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const mod = await import("../src/components/number-stepper/index.ts");
const {
  NumberStepper,
  NumberStepperRoot,
  NumberStepperGroup,
  NumberStepperValue,
  NumberStepperDecrementButton,
  NumberStepperIncrementButton,
  numberStepperVariants,
} = mod;

const flush = () => new Promise((r) => setTimeout(r, 0));
const display = (root: ParentNode) => root.querySelector("[data-slot=number-stepper-display]")!;
const text = (root: ParentNode) => display(root).textContent;

test("number-stepper: compound statics + variants", () => {
  assert.equal(NumberStepper, NumberStepperRoot);
  assert.equal(NumberStepper.Root, NumberStepperRoot);
  assert.equal(NumberStepper.Group, NumberStepperGroup);
  assert.equal(NumberStepper.Value, NumberStepperValue);
  assert.equal(NumberStepper.DecrementButton, NumberStepperDecrementButton);
  assert.equal(NumberStepper.IncrementButton, NumberStepperIncrementButton);
  assert.equal(numberStepperVariants().base(), "number-stepper number-stepper--md");
  assert.equal(numberStepperVariants({ size: "sm" }).incrementButton(), "number-stepper__button number-stepper__increment-button");
});

test("number-stepper: presses step the value, bounds disable buttons, signal writes update the display", async () => {
  const value = signal<number | null>(9);
  const calls: number[] = [];
  const r = render(() => (
    <NumberStepper aria-label="Count" value={value} minValue={0} maxValue={10} onChange={(v: number) => calls.push(v)}>
      <NumberStepper.Group>
        <NumberStepper.DecrementButton />
        <NumberStepper.Value />
        <NumberStepper.IncrementButton />
      </NumberStepper.Group>
    </NumberStepper>
  ));
  const inc = r.container.querySelector<HTMLButtonElement>("[data-slot=number-stepper-increment-button]")!;
  const dec = r.container.querySelector<HTMLButtonElement>("[data-slot=number-stepper-decrement-button]")!;
  assert.equal(text(r.container), "9");
  inc.click();
  await flush();
  assert.equal(value(), 10);
  assert.deepEqual(calls, [10]);
  assert.equal(text(r.container), "10");
  assert.equal(inc.disabled, true);
  value.set(5);
  await flush();
  assert.equal(text(r.container), "5");
  assert.equal(inc.disabled, false);
  dec.click();
  await flush();
  assert.equal(value(), 4);
  assert.equal(text(r.container), "4");
  r.unmount();
});

test("number-stepper: the display is one text, also after a change (digits in elements of their own turn round in RTL)", async () => {
  const value = signal<number | null>(120);
  const r = render(() => <NumberStepper aria-label="Count" value={value} />);
  assert.equal(display(r.container).childElementCount, 0);
  value.set(125);
  await flush();
  assert.equal(text(r.container), "125");
  assert.equal(display(r.container).childElementCount, 0);
  r.unmount();
});

test("number-stepper: words for values stand in the display and describe the input", async () => {
  const value = signal<number | null>(1);
  const r = render(() => (
    <NumberStepper aria-label="Fan" value={value} minValue={0} maxValue={3} valueLabel={(at) => (at === 0 ? "Off" : at === 3 ? "All at once" : undefined)} />
  ));
  const input = r.container.querySelector("input")!;
  await flush();
  assert.equal(text(r.container), "1");
  assert.equal(input.getAttribute("aria-describedby"), null);
  value.set(0);
  await flush();
  assert.equal(text(r.container), "Off");
  assert.equal(input.value, "0");
  assert.equal(input.getAttribute("aria-describedby"), display(r.container).id);
  // The pill is as wide as the longest of them.
  const widest = Array.from(r.container.querySelectorAll("[data-slot=number-stepper-sizer] span"), (span) => span.textContent);
  assert.ok(widest.includes("All at once"), widest.join());
  r.unmount();
});

test("number-stepper: isCollapsible is its plus button alone at the lowest value, with a bin one step above it", async () => {
  const value = signal<number | null>(0);
  const r = render(() => <NumberStepper aria-label="Croissants" value={value} isCollapsible />);
  const group = r.container.querySelector("[data-slot=number-stepper-group]")!;
  const [minus, plus] = r.container.querySelectorAll("button") as unknown as [HTMLButtonElement, HTMLButtonElement];
  assert.equal(group.getAttribute("data-collapsed"), "true");
  assert.equal(minus.disabled, true);
  plus.click();
  await flush();
  assert.equal(value(), 1);
  assert.equal(group.hasAttribute("data-collapsed"), false);
  assert.equal(group.getAttribute("data-last"), "true");
  assert.ok(minus.querySelector("[data-slot=number-stepper-remove-icon]"));
  value.set(2);
  await flush();
  assert.equal(group.hasAttribute("data-last"), false);
  minus.focus();
  value.set(0);
  await flush();
  assert.equal(document.activeElement, plus, "the focus does not stay on a hidden button");
  r.unmount();
});

test("number-stepper: format + live size", async () => {
  const size = signal<"sm" | "md" | "lg">("sm");
  const r = render(() => (
    <NumberStepper aria-label="Nights" defaultValue={2} size={size()}>
      <NumberStepper.Group>
        <NumberStepper.Value format={(v) => `${v} nights`} />
      </NumberStepper.Group>
    </NumberStepper>
  ));
  assert.equal(text(r.container), "2 nights");
  const root = r.container.querySelector("[data-slot=number-stepper]")!;
  assert.match(root.className, /--sm/);
  size.set("lg");
  await flush();
  assert.match(root.className, /--lg/);
  r.unmount();
});

test("number-stepper: the text being edited shows until a step, Enter or blur", async () => {
  const r = render(() => <NumberStepper aria-label="Count" defaultValue={3} />);
  const input = r.container.querySelector("input")!;
  const wrapper = r.container.querySelector("[data-slot=number-stepper-value]")!;
  const isEditing = () => wrapper.hasAttribute("data-editing");
  const send = (type: string, init: object = {}) => input.dispatchEvent(Object.assign(new window.Event(type, { bubbles: true, cancelable: true }), init));
  const press = (key: string, init: object = {}) => send("keydown", { key, ...init });

  input.focus();
  assert.equal(isEditing(), false, "focus alone is no edit");
  send("beforeinput", { inputType: "insertText", data: "4" });
  assert.equal(isEditing(), true);
  press("ArrowUp");
  assert.equal(isEditing(), false);
  press("ArrowLeft");
  assert.equal(isEditing(), true);
  press("Enter");
  send("beforeinput", { inputType: "insertLineBreak" });
  assert.equal(isEditing(), false);
  press("a", { ctrlKey: true });
  assert.equal(isEditing(), true);
  send("focusout");
  assert.equal(isEditing(), false);
  send("compositionstart");
  assert.equal(isEditing(), true);
  send("wheel", { deltaY: 0 });
  assert.equal(isEditing(), false);
  r.unmount();
});

test("number-stepper: a function child reads value and text, and an app hears the press of both buttons", async () => {
  const pressed: string[] = [];
  let runs = 0;
  const r = render(() => (
    <NumberStepper aria-label="Seats" defaultValue={2}>
      <NumberStepper.Group>
        <NumberStepper.DecrementButton onPressStart={() => pressed.push("minus")}>less</NumberStepper.DecrementButton>
        <NumberStepper.Value format={(value) => `${value} seats`}>
          {({ value, text: words }) => {
            runs++;
            return <b data-n={value()}>{words()}</b>;
          }}
        </NumberStepper.Value>
        <NumberStepper.IncrementButton onPressStart={() => pressed.push("plus")} />
      </NumberStepper.Group>
    </NumberStepper>
  ));
  const [minus, plus] = r.container.querySelectorAll("button") as unknown as [HTMLButtonElement, HTMLButtonElement];
  const drawn = r.container.querySelector("b")!;
  assert.equal(drawn.textContent, "2 seats");
  plus.click();
  await flush();
  minus.click();
  minus.click();
  await flush();
  assert.equal(r.container.querySelector("b"), drawn, "the same element");
  assert.equal(runs, 1);
  assert.equal(drawn.textContent, "1 seats");
  assert.equal(drawn.getAttribute("data-n"), "1");
  assert.deepEqual(pressed, ["plus", "minus", "minus"]);
  assert.equal(minus.textContent, "less");
  assert.equal(minus.querySelector("svg"), null);
  r.unmount();
});
