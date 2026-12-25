// ApprovalCard in the DOM (happy-dom): approve with an error and a second try, question flow with real radios and checkboxes,
// keyboard, focus, controlled status, own layout from parts.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { signal } = await import("@rivetjs/reactivity");
const { render } = await import("@rivetjs/runtime/testing");
const { ApprovalCard } = await import("../src/components/approval-card/index.ts");
type Status = import("../src/components/approval-card/index.ts").ApprovalStatus;

const W = window as unknown as { PointerEvent: typeof PointerEvent; MouseEvent: typeof MouseEvent; KeyboardEvent: typeof KeyboardEvent; Event: typeof Event };
const pointer = (el: Element) => {
  const init = { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", button: 0, width: 1, height: 1, isPrimary: true };
  el.dispatchEvent(new W.PointerEvent("pointerdown", init));
  el.dispatchEvent(new W.PointerEvent("pointerup", init));
};
const press = (el: Element) => {
  pointer(el);
  el.dispatchEvent(new W.MouseEvent("click", { bubbles: true, cancelable: true, button: 0, detail: 1 }));
};
const wait = (ms = 20) => new Promise((resolve) => setTimeout(resolve, ms));
const button = (root: Element, name: string) => {
  const found = [...root.querySelectorAll("button")].find((el) => (el.getAttribute("aria-label") ?? el.textContent)!.trim() === name);
  assert.ok(found, `button ${name}`);
  return found;
};
/** Picks a radio or a checkbox by its value, as a mouse does. */
const pick = (root: Element, value: string) => {
  const input = root.querySelector<HTMLInputElement>(`input[value="${value}"]`)!;
  pointer(input);
  input.click();
};
const slot = (root: Element, name: string) => root.querySelector<HTMLElement>(`[data-slot=${name}]`)!;
const open = (el: Element) => el.getAttribute("data-open") === "true" && !el.hasAttribute("inert");

test("approval-card: approving is busy, fails, works on the second try and folds into the result", async () => {
  let fail = true;
  const seen: Status[] = [];
  const r = render(() => (
    <ApprovalCard
      title="Run a database migration?"
      labels={{ error: "The database did not answer." }}
      onStatusChange={(status) => seen.push(status)}
      onApprove={async () => {
        await wait(5);
        if (fail) throw new Error("ECONNREFUSED");
      }}
      onReject={() => {}}
    />
  ));
  const card = slot(r.container as Element, "approval-card");
  const approve = button(card, "Approve");
  approve.focus();
  press(approve);
  await wait(1);
  assert.equal(slot(card, "approval-card-body").getAttribute("aria-busy"), "true");
  assert.equal(approve.getAttribute("data-pending"), "true");
  assert.equal(button(card, "Reject").disabled, true);
  await wait();
  assert.equal(slot(card, "approval-card-body").hasAttribute("aria-busy"), false);
  assert.ok(open(slot(card, "approval-card-error")));
  assert.match(slot(card, "approval-card-error").textContent!, /The database did not answer\./);
  fail = false;
  press(approve);
  await wait();
  assert.equal(card.dataset.status, "approved");
  assert.ok(open(slot(card, "approval-card-result")));
  assert.ok(!open(slot(card, "approval-card-body")));
  assert.match(slot(card, "approval-card-result").textContent!, /Approved.*Run a database migration\?/);
  assert.equal(document.activeElement, card, "focus stays on the card");
  assert.deepEqual(seen, ["approved"]);
  r.unmount();
});

const QUESTIONS = [
  {
    id: "database",
    title: "Which database should I use?",
    options: [
      { value: "postgres", label: "Postgres", description: "Best for a shared server" },
      { value: "sqlite", label: "SQLite" },
      { value: "oracle", label: "Oracle", disabled: true },
    ],
  },
  {
    id: "extras",
    title: "What should I set up?",
    multiple: true,
    options: [
      { value: "seed", label: "Sample data" },
      { value: "backup", label: "Daily backups" },
    ],
  },
  { id: "name", title: "What is the project called?", allowCustom: true, customPlaceholder: "Project name" },
];

test("approval-card: three questions, by pointer and keyboard, back keeps answers", async () => {
  const sent: unknown[] = [];
  const r = render(() => <ApprovalCard questions={QUESTIONS} autoAdvanceDelay={5} onSubmit={(answers) => sent.push(answers)} />);
  const card = slot(r.container as Element, "approval-card");
  const question = (id: string) => card.querySelector<HTMLElement>(`[data-approval-question=${id}]`)!;
  const label = () => document.getElementById(card.getAttribute("aria-labelledby")!)!.textContent;
  assert.equal(label(), "Which database should I use?");
  assert.equal(question("database").querySelector("[role=radiogroup]")!.getAttribute("aria-labelledby"), card.getAttribute("aria-labelledby"));
  assert.equal(button(card, "Next").disabled, true);
  assert.equal(button(card, "Back").disabled, true);
  assert.equal(card.querySelector<HTMLInputElement>("input[value=oracle]")!.disabled, true);

  button(card, "Next").focus();
  pick(card, "postgres");
  card.querySelector<HTMLInputElement>("input[value=postgres]")!.focus();
  await wait(1);
  assert.ok(open(question("database")), "the choice is seen before the step changes");
  await wait(30);
  assert.ok(open(question("extras")));
  assert.ok(!open(question("database")));
  assert.equal(document.activeElement!.textContent, "What should I set up?");

  assert.equal(button(card, "Next").disabled, true);
  pick(card, "seed");
  pick(card, "backup");
  await wait();
  press(button(card, "Back"));
  await wait();
  assert.equal(card.querySelector<HTMLInputElement>("input[value=postgres]")!.checked, true);
  press(button(card, "Next"));
  await wait();
  press(button(card, "Next"));
  await wait();

  const input = question("name").querySelector<HTMLInputElement>("input")!;
  assert.equal(input.getAttribute("aria-label"), "Project name");
  assert.equal(button(card, "Submit response").disabled, true);
  input.focus();
  input.value = "Harbor";
  input.dispatchEvent(new W.Event("input", { bubbles: true }));
  await wait();
  assert.equal(button(card, "Submit response").disabled, false);
  input.dispatchEvent(new W.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
  await wait();
  assert.deepEqual(sent, [{ database: { values: ["postgres"] }, extras: { values: ["seed", "backup"] }, name: { values: [], custom: "Harbor" } }]);
  assert.match(slot(card, "approval-card-result").textContent!, /Answered.*Postgres, Sample data, Daily backups, Harbor/);
  r.unmount();
});

test("approval-card: a live status folds and unfolds the card; dismiss calls its handler", async () => {
  const status = signal<Status>("pending");
  let dismissed = 0;
  const r = render(() => <ApprovalCard title="Send 240 invoices" status={status()} onApprove={() => status.set("approved")} onDismiss={() => dismissed++} />);
  const card = slot(r.container as Element, "approval-card");
  press(button(card, "Dismiss"));
  assert.equal(dismissed, 1);
  press(button(card, "Approve"));
  await wait();
  assert.equal(card.dataset.status, "approved");
  status.set("pending");
  await wait();
  assert.ok(open(slot(card, "approval-card-body")));
  assert.match(slot(card, "approval-card-result").textContent!, /Approved/, "the line keeps its text while it folds away");
  status.set("submitting");
  await wait();
  assert.equal(button(card, "Approve").getAttribute("data-pending"), "true");
  r.unmount();
});

test("approval-card: own layout from parts, danger tone", async () => {
  const r = render(() => (
    <ApprovalCard.Root tone="danger" onApprove={() => {}} aria-label="Delete the workspace">
      <ApprovalCard.Body>
        <ApprovalCard.Content>42 projects</ApprovalCard.Content>
        <ApprovalCard.Footer>
          <ApprovalCard.ApproveButton>Delete</ApprovalCard.ApproveButton>
        </ApprovalCard.Footer>
      </ApprovalCard.Body>
      <ApprovalCard.Result>{(status) => `Workspace: ${status}`}</ApprovalCard.Result>
    </ApprovalCard.Root>
  ));
  const card = slot(r.container as Element, "approval-card");
  assert.equal(card.getAttribute("aria-label"), "Delete the workspace");
  assert.equal(card.hasAttribute("aria-labelledby"), false);
  const remove = button(card, "Delete");
  assert.match(remove.className, /button--danger/);
  press(remove);
  await wait();
  assert.equal(slot(card, "approval-card-result").textContent!.trim(), "Workspace: approved");
  r.unmount();
  assert.throws(() => render(() => <ApprovalCard.Footer />), /inside ApprovalCard\.Root/);
});
