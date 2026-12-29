// DOM-target suite: `InputOTP` (upstream input-otp tests ported) + the vendored input-otp 1.5.0 port (`src/vendor/input-otp`).
// Typing = `value` + an `input` event (happy-dom; upstream user-event); a real paste, the selection mirror and the fake caret
// run in Chromium (`tests-components/input-otp.test.ts`).
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom(); // + FocusEvent, getComputedStyle (password-manager badge space check)
// Changes are there at once: the motion is tested in cdk (`code-motion`), and happy-dom reports a cancelled animation as an unhandled rejection.
Element.prototype.animate = undefined as never;

const { render, flush } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const mod = await import("../src/components/input-otp/index.ts");
const { InputOTP, InputOTPRoot, inputOTPVariants, REGEXP_ONLY_DIGITS, REGEXP_ONLY_CHARS, REGEXP_ONLY_DIGITS_AND_CHARS } = mod;
const { FieldError } = await import("../src/components/field-error/index.ts");

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const input = (root: ParentNode) => root.querySelector('[data-slot="input-otp"]') as HTMLInputElement;
const type = (el: HTMLInputElement, text: string) => {
  el.focus();
  for (const ch of text) {
    el.value += ch;
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
};

const renderOtp = (props: Record<string, unknown> = {}) =>
  render(() => (
    <InputOTP maxLength={6} {...props}>
      <InputOTP.Group>
        <InputOTP.Slot index={0} />
        <InputOTP.Slot index={1} />
        <InputOTP.Slot index={2} />
      </InputOTP.Group>
      <InputOTP.Separator />
      <InputOTP.Group>
        <InputOTP.Slot index={3} />
        <InputOTP.Slot index={4} />
        <InputOTP.Slot index={5} />
      </InputOTP.Group>
    </InputOTP>
  ));

test("index: compound parts, named exports, variants, regexp constants (upstream index.ts)", () => {
  assert.equal(InputOTP, InputOTPRoot);
  assert.equal(InputOTP.Root, InputOTPRoot);
  for (const k of ["Group", "Slot", "Separator"] as const) assert.equal(typeof InputOTP[k], "function");
  assert.equal(typeof inputOTPVariants, "function");
  assert.equal(REGEXP_ONLY_DIGITS, "^\\d+$");
  assert.equal(REGEXP_ONLY_CHARS, "^[a-zA-Z]+$");
  assert.equal(REGEXP_ONLY_DIGITS_AND_CHARS, "^[a-zA-Z0-9]+$");
});

test("upstream: exposes root and compound data-slots", () => {
  const r = renderOtp();
  assert.ok(input(r.container));
  assert.equal(r.container.querySelectorAll('[data-slot="input-otp-group"]').length, 2);
  assert.equal(r.container.querySelectorAll('[data-slot="input-otp-slot"]').length, 6);
  assert.ok(r.container.querySelector('[data-slot="input-otp-separator"]'));
  r.unmount();
});

test("upstream: exposes BEM block on the container; input + parts carry their slot classes", () => {
  const r = renderOtp();
  const container = r.container.querySelector('[data-input-otp-container="true"]')!;
  assert.ok(container, "container data attribute");
  assert.match(container.className, /\binput-otp\b/);
  const slots = inputOTPVariants({});
  assert.equal(container.className, slots.base());
  assert.equal(input(r.container).className, slots.input());
  assert.equal(r.container.querySelector('[data-slot="input-otp-group"]')!.className, slots.group());
  assert.equal(r.container.querySelector('[data-slot="input-otp-slot"]')!.className, slots.slot());
  assert.equal(r.container.querySelector('[data-slot="input-otp-separator"]')!.className, slots.separator());
  assert.equal(container.getAttribute("translate"), "no");
  r.unmount();
});

test("vendor: input attributes (autocomplete, inputmode, maxlength, spellcheck, pattern, aria-placeholder, data-input-otp)", () => {
  const r = renderOtp({ pattern: REGEXP_ONLY_DIGITS, placeholder: "000000", name: "code" });
  const el = input(r.container);
  assert.equal(el.getAttribute("autocomplete"), "one-time-code");
  assert.equal(el.getAttribute("inputmode"), "numeric");
  assert.equal(el.maxLength, 6);
  assert.equal(el.getAttribute("spellcheck"), "false");
  assert.equal(el.getAttribute("pattern"), "^\\d+$");
  assert.equal(el.getAttribute("aria-placeholder"), "000000");
  assert.equal(el.getAttribute("name"), "code");
  assert.equal(el.getAttribute("data-input-otp"), "true");
  assert.equal(el.getAttribute("data-input-otp-placeholder-shown"), "true");
  r.unmount();
});

test("vendor: a letter pattern defaults to a text keyboard without auto-capitalisation; explicit props win", () => {
  for (const [props, mode, cap, corr] of [
    [{}, "numeric", null, null],
    [{ pattern: REGEXP_ONLY_CHARS }, "text", "off", "off"],
    [{ pattern: REGEXP_ONLY_DIGITS_AND_CHARS }, "text", "off", "off"],
    [{ pattern: REGEXP_ONLY_CHARS, inputMode: "email", autoCapitalize: "words", autoCorrect: "on" }, "email", "words", "on"],
  ] as const) {
    const r = renderOtp(props);
    const el = input(r.container);
    assert.equal(el.getAttribute("inputmode"), mode, JSON.stringify(props));
    assert.equal(el.getAttribute("autocapitalize"), cap, JSON.stringify(props));
    assert.equal(el.getAttribute("autocorrect"), corr, JSON.stringify(props));
    r.unmount();
  }
});

test("upstream: calls onChange while typing digits", async () => {
  const calls: string[] = [];
  const r = renderOtp({ onChange: (v: string) => calls.push(v) });
  type(input(r.container), "12");
  await flush();
  assert.ok(calls.length > 0);
  assert.equal(calls.at(-1), "12");
  assert.equal(r.container.querySelectorAll('[data-filled="true"]').length, 2);
  assert.equal(r.container.querySelector('[data-slot="input-otp-slot-value"]')!.textContent, "1");
  assert.equal(input(r.container).hasAttribute("data-input-otp-placeholder-shown"), false);
  r.unmount();
});

test("typing keeps the earlier slots' value nodes (their roll-in does not replay)", async () => {
  const r = renderOtp();
  const el = input(r.container);
  const values = () => [...r.container.querySelectorAll('[data-slot="input-otp-slot-value"]')];
  type(el, "1");
  await flush();
  const [first] = values();
  type(el, "2");
  await flush();
  // Booleans: a failing assert on happy-dom nodes inspects their whole object graph (GBs).
  assert.ok(values()[0] === first, "slot 0 value kept after the second digit");
  const second = values()[1];
  type(el, "3");
  await flush();
  assert.ok(values()[0] === first && values()[1] === second, "slots 0 + 1 values kept after the third digit");
  assert.deepEqual(
    values().map((v) => v.textContent),
    ["1", "2", "3"],
  );
  r.unmount();
});

test("upstream: calls onComplete when maxLength is reached", async () => {
  const done: string[] = [];
  const r = renderOtp({ maxLength: 4, onComplete: (v: string) => done.push(v) });
  type(input(r.container), "123");
  await flush();
  assert.deepEqual(done, []);
  type(input(r.container), "4");
  await flush();
  assert.deepEqual(done, ["1234"]);
  r.unmount();
});

// COLD-FIX-B (2026-10-27): a value already in the input when its mount effect runs (browser-restored, or typed into a cold
// resumed page before the boundary adopted) is synced and completes like typing (upstream: the sync's `onChange` re-renders and
// the `[value]` effect sees the previous render's ""). Before, the onComplete effect's first run already saw the synced value
// as its "previous" one: a cold fill of all six digits never called onComplete (ui-docs `input-otp-on-complete`).
test("vendor: a full value present before the mount effect calls onComplete", async () => {
  const done: string[] = [];
  const changes: string[] = [];
  const r = renderOtp({ maxLength: 4, onComplete: (v: string) => done.push(v), onChange: (v: string) => changes.push(v) });
  try {
    const el = input(r.container);
    el.value = "1234";
    await flush();
    await wait(0);
    assert.deepEqual(changes, ["1234"]);
    assert.deepEqual(done, ["1234"]);
  } finally {
    r.unmount();
  }
});

test("upstream: supports disabled state", async () => {
  const calls: string[] = [];
  const r = renderOtp({ isDisabled: true, onChange: (v: string) => calls.push(v) });
  const el = input(r.container);
  assert.equal(el.disabled, true);
  assert.equal(el.getAttribute("data-disabled"), "true");
  for (const s of r.container.querySelectorAll('[data-slot="input-otp-slot"]')) assert.equal(s.getAttribute("data-disabled"), "true");
  assert.equal((r.container.querySelector("[data-input-otp-container]") as HTMLElement).style.cursor, "default");
  // A disabled input receives no input events from the user (upstream user-event types nothing).
  await wait(60);
  assert.deepEqual(calls, []);
  r.unmount();
});

test("upstream: supports invalid state with FieldError", async () => {
  const r = render(() => (
    <InputOTP isInvalid maxLength={6} validationErrors={["Invalid code"]}>
      <InputOTP.Group>
        <InputOTP.Slot index={0} />
        <InputOTP.Slot index={1} />
        <InputOTP.Slot index={2} />
      </InputOTP.Group>
      <FieldError>Invalid code</FieldError>
    </InputOTP>
  ));
  await flush();
  assert.equal(input(r.container).getAttribute("data-invalid"), "true");
  assert.equal(r.container.querySelector('[data-slot="input-otp-slot"]')!.getAttribute("data-invalid"), "true");
  const error = r.container.querySelector('[data-slot="field-error"]');
  assert.ok(error, "FieldError renders under an invalid InputOTP");
  assert.equal(error!.textContent, "Invalid code");
  r.unmount();
});

test("upstream: supports filling slots from paste (pasteTransformer path; native paste in Chromium)", async () => {
  const calls: string[] = [];
  const r = renderOtp({ onChange: (v: string) => calls.push(v), pasteTransformer: (s: string) => s.replace(/-/g, "") });
  const el = input(r.container);
  el.focus();
  const event = new Event("paste", { bubbles: true, cancelable: true }) as Event & { clipboardData: unknown };
  event.clipboardData = { getData: () => "654-321" };
  el.dispatchEvent(event);
  await flush();
  assert.equal(event.defaultPrevented, true);
  assert.equal(calls.at(-1), "654321");
  assert.equal(r.container.querySelectorAll('[data-filled="true"]').length, 6);
  r.unmount();
});

test("vendor: pattern rejects a non-matching value (input keeps the previous value)", async () => {
  const calls: string[] = [];
  const r = renderOtp({ pattern: REGEXP_ONLY_DIGITS, onChange: (v: string) => calls.push(v) });
  const el = input(r.container);
  type(el, "1a");
  await flush();
  assert.deepEqual(calls, ["1"]);
  assert.equal(el.value, "1");
  r.unmount();
});

test("vendor: two-way Signal value + live string value", async () => {
  const code = signal("12");
  const r = renderOtp({ value: code });
  const el = input(r.container);
  assert.equal(el.value, "12");
  assert.equal(r.container.querySelectorAll('[data-filled="true"]').length, 2);
  type(el, "3");
  await flush();
  assert.equal(code(), "123");
  code.set("");
  await flush();
  assert.equal(el.value, "");
  assert.equal(r.container.querySelectorAll('[data-filled="true"]').length, 0);
  r.unmount();

  // Controlled string: an owner that ignores onChange keeps the shown value.
  const fixed = signal("9");
  const r2 = render(() => (
    <InputOTP maxLength={4} value={fixed()}>
      <InputOTP.Group>
        <InputOTP.Slot index={0} />
        <InputOTP.Slot index={1} />
      </InputOTP.Group>
    </InputOTP>
  ));
  const el2 = input(r2.container);
  type(el2, "8");
  await flush();
  assert.equal(el2.value, "9");
  fixed.set("98");
  await flush();
  assert.equal(el2.value, "98");
  assert.equal(r2.container.querySelectorAll('[data-filled="true"]').length, 2);
  r2.unmount();
});

test("vendor: focus marks the active slot + fake caret; blur clears it", async () => {
  const r = renderOtp();
  const el = input(r.container);
  el.dispatchEvent(new FocusEvent("focus"));
  el.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
  await flush();
  const first = r.container.querySelector('[data-slot="input-otp-slot"]')!;
  assert.equal(first.getAttribute("data-active"), "true");
  assert.ok(first.querySelector('[data-slot="input-otp-caret"]'), "fake caret in the empty active slot");
  el.dispatchEvent(new FocusEvent("blur"));
  el.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
  await flush();
  assert.equal(first.hasAttribute("data-active"), false);
  r.unmount();
});

test("a selected digit is marked: iOS draws an edge of its selection, the field moves its unseen text away", async () => {
  const code = signal("12");
  const r = render(() => <InputOTP maxLength={4} value={code} />);
  const el = input(r.container);
  const focus = async () => {
    el.dispatchEvent(new FocusEvent("focus"));
    await flush();
  };
  await focus();
  assert.equal(el.hasAttribute("data-input-otp-selected"), false, "a caret after the second digit selects nothing");
  code.set("1234");
  await flush();
  await focus();
  assert.equal(el.getAttribute("data-input-otp-selected"), "true", "the last digit of a full code is selected");
  // Only then: an empty field with its text moved away has no Paste menu on iOS.
  const css = [...(document.getElementById("input-otp-style") as HTMLStyleElement).sheet!.cssRules].map((rule) => rule.cssText).join(" ");
  assert.match(css, /\[data-input-otp-selected\] \{[^}]*text-indent: -2em/);
  r.unmount();
});

test("variant + class / inputClass; live variant updates in place", async () => {
  const variant = signal<"primary" | "secondary">("secondary");
  const r = render(() => (
    <InputOTP class="my-otp" inputClass="my-input" maxLength={2} variant={variant()}>
      <InputOTP.Group>
        <InputOTP.Slot class="my-slot" index={0} />
        <InputOTP.Slot index={1} />
      </InputOTP.Group>
    </InputOTP>
  ));
  const container = r.container.querySelector("[data-input-otp-container]")!;
  assert.equal(container.className, inputOTPVariants({ variant: "secondary" }).base({ className: "my-otp" }));
  assert.equal(input(r.container).className, inputOTPVariants({}).input({ className: "my-input" }));
  assert.match(r.container.querySelector('[data-slot="input-otp-slot"]')!.className, /\binput-otp__slot\b.*\bmy-slot\b/);
  variant.set("primary");
  await flush();
  assert.equal(r.container.querySelector("[data-input-otp-container]"), container, "container kept");
  assert.equal(container.className, inputOTPVariants({ variant: "primary" }).base({ className: "my-otp" }));
  r.unmount();
});

test("parts outside an InputOTP render without slot classes", () => {
  const r = render(() => (
    <div>
      <InputOTP.Group class="g" />
      <InputOTP.Separator />
    </div>
  ));
  assert.equal(r.container.querySelector('[data-slot="input-otp-group"]')!.className, "g");
  assert.equal(r.container.querySelector('[data-slot="input-otp-separator"]')!.getAttribute("class") ?? "", "");
  r.unmount();
});

test("a confirmed code is a result: the focus leaves, a tap goes past it, nothing can be typed; a new one is a field again", async () => {
  const confirmed = signal(false);
  const r = render(() => <InputOTP maxLength={6} defaultValue="123456" isConfirmed={confirmed()} />);
  const el = input(r.container);
  const slots = () => r.container.querySelectorAll("[data-slot=input-otp-slot][data-confirmed]").length;
  el.focus();
  el.dispatchEvent(new FocusEvent("focus"));
  await flush();
  assert.equal(el.readOnly, false);
  assert.equal(slots(), 0);
  assert.equal(r.container.querySelectorAll("[data-active]").length, 1);

  confirmed.set(true);
  await flush();
  assert.ok(document.activeElement !== el, "the field has given the focus back");
  assert.equal(el.readOnly, true);
  assert.equal(el.style.pointerEvents, "none");
  assert.equal(slots(), 6);
  // Reached with the keyboard it can be read; no box asks for a digit.
  el.dispatchEvent(new FocusEvent("focus"));
  await flush();
  assert.equal(r.container.querySelectorAll("[data-active]").length, 0);

  confirmed.set(false);
  await flush();
  assert.equal(el.readOnly, false);
  assert.equal(el.style.pointerEvents, "all");
  assert.equal(slots(), 0);
  r.unmount();
});

test("a confirmed code: one result with its digits and a tick, nobody reads it twice; gone when it is a field again", () => {
  const confirmed = signal(false);
  const r = render(() => <InputOTP maxLength={4} defaultValue="1234" isConfirmed={confirmed()} />);
  const result = () => r.container.querySelector("[data-slot=input-otp-result]");
  assert.equal(result(), null);
  confirmed.set(true);
  flush();
  assert.equal(result()!.textContent, "1234");
  assert.equal(result()!.getAttribute("aria-hidden"), "true");
  assert.equal(result()!.querySelectorAll("svg").length, 1);
  confirmed.set(false);
  flush();
  assert.equal(result(), null);
  r.unmount();
});

test("confirmedIcon: own content, or none", () => {
  const own = render(() => <InputOTP maxLength={2} defaultValue="12" isConfirmed confirmedIcon={<b>ok</b>} />);
  assert.equal(own.container.querySelector("[data-slot=input-otp-result]")!.textContent, "12ok");
  own.unmount();
  const none = render(() => <InputOTP maxLength={2} defaultValue="12" isConfirmed confirmedIcon={null} />);
  assert.equal(none.container.querySelector("[data-slot=input-otp-result] svg"), null);
  none.unmount();
});

test("isPending: every box and the field say so, no box is typed into; the code can still be changed", async () => {
  const pending = signal(false);
  const r = render(() => <InputOTP maxLength={4} isPending={pending()} />);
  const el = input(r.container);
  type(el, "12");
  await wait(20);
  flush();
  const count = (state: string) => r.container.querySelectorAll(`[data-slot=input-otp-slot][data-${state}]`).length;
  assert.deepEqual([count("pending"), count("active"), el.getAttribute("aria-busy")], [0, 1, null]);
  pending.set(true);
  flush();
  assert.deepEqual([count("pending"), count("active"), el.getAttribute("aria-busy")], [4, 0, "true"]);
  assert.equal(el.readOnly, false);
  r.unmount();
});
