// `InputGroupPasswordToggle`: state, words and what an app can replace. The motion is tested in cdk (`password-reveal`).
import { test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();
vi.mock("@rivetjs/cdk/password-reveal", () => ({
  attachPasswordReveal: (input: HTMLInputElement) => ({
    isVisible: false,
    show(is: boolean) {
      this.isVisible = is;
      input.type = is ? "text" : "password";
    },
  }),
}));

const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { InputGroup, InputGroupPasswordToggle } = await import("../src/components/input-group/index.ts");

const press = async (button: HTMLElement) => {
  button.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
  await flush();
};
const parts = (container: unknown) => ({
  input: (container as ParentNode).querySelector("input")!,
  button: (container as ParentNode).querySelector<HTMLButtonElement>('[data-slot="input-group-password-toggle"]')!,
});

test("a press before the motion is loaded waits for it for a moment; pressed twice it stays as it was", async () => {
  const { askPasswordReveal, showPassword } = await import("../src/utils/password-reveal.ts");
  document.body.innerHTML =
    '<div><input type="password" value="kayak"><button></button></div><div><input type="password" value="kayak"><button></button></div>';
  const [first, second] = document.body.children as unknown as [Element, Element];
  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
  askPasswordReveal();
  showPassword(first.querySelector("button")!, true, true);
  showPassword(second.querySelector("button")!, true, true);
  showPassword(second.querySelector("button")!, false, true);
  assert.equal(first.querySelector("input")!.type, "password");
  await wait(200);
  assert.equal(first.querySelector("input")!.type, "text");
  assert.equal(second.querySelector("input")!.type, "password");
  document.body.innerHTML = "";
});

test("shows and hides the password of its field, and says which of both comes", async () => {
  const seen: boolean[] = [];
  const { container } = render(() => (
    <InputGroup>
      <InputGroup.Input type="password" value="kayak" />
      <InputGroup.Suffix>
        <InputGroupPasswordToggle isAnimated={false} onVisibleChange={(is) => seen.push(is)} />
      </InputGroup.Suffix>
    </InputGroup>
  ));
  const { input, button } = parts(container);
  await flush();
  assert.equal(button.getAttribute("aria-label"), "Show password");
  assert.equal(input.type, "password");
  await press(button);
  assert.equal(button.getAttribute("aria-label"), "Hide password");
  assert.equal(button.getAttribute("data-visible"), "true");
  assert.equal(input.type, "text");
  assert.equal(input.value, "kayak");
  await press(button);
  assert.equal(input.type, "password");
  assert.deepEqual(seen, [true, false]);
});

test("a signal of the app shows it too, and gets what the button does", async () => {
  const isVisible = signal(false);
  const { container } = render(() => (
    <InputGroup>
      <InputGroup.Input type="password" value="kayak" />
      <InputGroupPasswordToggle isAnimated={false} isVisible={isVisible} />
    </InputGroup>
  ));
  const { input, button } = parts(container);
  isVisible.set(true);
  await flush();
  assert.equal(input.type, "text");
  await press(button);
  assert.equal(isVisible(), false);
  assert.equal(input.type, "password");
});

test("own words and an own drawing", async () => {
  const { container } = render(() => (
    <InputGroup>
      <InputGroup.Input type="password" />
      <InputGroupPasswordToggle labels={{ show: "Zeigen", hide: "Verbergen" }}>
        {({ isVisible }) => <b>{isVisible() ? "hide" : "show"}</b>}
      </InputGroupPasswordToggle>
    </InputGroup>
  ));
  const { button } = parts(container);
  assert.equal(button.getAttribute("aria-label"), "Zeigen");
  assert.equal(button.textContent, "show");
  await press(button);
  assert.equal(button.getAttribute("aria-label"), "Verbergen");
  assert.equal(button.textContent, "hide");
});
