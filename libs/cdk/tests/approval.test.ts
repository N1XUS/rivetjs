// `@rivetjs/cdk/approval`: steps and answers, auto-advance, async actions with errors, controlled state, focus and speech.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installDom } from "./install-dom.ts";

installDom();

const { createRoot, effect, signal } = await import("@rivetjs/reactivity");
const { setInteractionModality } = await import("../interactions/focus-visible.tsx");
const { approvalAnswerLabels, createApproval } = await import("../approval/index.tsx");
type Options = NonNullable<Parameters<typeof createApproval>[0]>;

const QUESTIONS = [
  {
    id: "database",
    title: "Which database should I use?",
    options: [
      { value: "postgres", label: "Postgres" },
      { value: "sqlite", label: "SQLite" },
    ],
    allowCustom: true,
  },
  { id: "extras", title: "What should I set up?", multiple: true, options: [{ value: "seed", label: "Sample data" }], allowCustom: true },
  { id: "name", title: "What is the project called?", allowCustom: true },
];
const wait = (ms = 0) => new Promise((resolve) => setTimeout(resolve, ms));
const make = (options: Options = {}) => createRoot(() => createApproval(options));

test("approval: next waits for an answer, back keeps it, the last step submits every answer", () => {
  const sent: unknown[] = [];
  const { value: flow } = make({ questions: QUESTIONS, onSubmit: (answers) => void sent.push(answers) });
  flow.next();
  assert.equal(flow.step(), 0, "no answer yet");
  flow.choose("database", ["sqlite"]);
  flow.next();
  assert.equal(flow.step(), 1);
  flow.back();
  assert.deepEqual(flow.answer("database").values, ["sqlite"]);
  flow.next();
  flow.choose("extras", ["seed"]);
  flow.write("extras", "Nightly backups");
  flow.next();
  flow.write("name", "   ");
  assert.equal(flow.isAnswered("name"), false, "blank text is no answer");
  flow.next();
  assert.equal(sent.length, 0);
  flow.write("name", "Harbor");
  flow.next();
  assert.equal(flow.status(), "answered");
  assert.deepEqual(sent, [
    { database: { values: ["sqlite"] }, extras: { values: ["seed"], custom: "Nightly backups" }, name: { values: [], custom: "Harbor" } },
  ]);
  assert.deepEqual(approvalAnswerLabels(QUESTIONS, flow.answers()), ["SQLite", "Sample data", "Nightly backups", "Harbor"]);
  flow.choose("database", ["postgres"]);
  assert.deepEqual(flow.answer("database").values, ["sqlite"], "a settled flow takes no answer");
});

test("approval: single choice holds one answer: option or own text", () => {
  const { value: flow } = make({ questions: QUESTIONS });
  flow.choose("database", ["postgres"]);
  flow.write("database", "CockroachDB");
  assert.deepEqual(flow.answer("database"), { values: [], custom: "CockroachDB" });
  flow.choose("database", ["postgres"]);
  assert.deepEqual(flow.answer("database"), { values: ["postgres"] });
});

test("approval: a pointer choice goes on after the pause; keys, multiple choice, autoAdvance false and the last step do not", async () => {
  setInteractionModality("pointer");
  const { value: flow } = make({ questions: QUESTIONS, autoAdvanceDelay: 5 });
  flow.choose("database", ["postgres"]);
  assert.equal(flow.step(), 0);
  await wait(20);
  assert.equal(flow.step(), 1);
  flow.choose("extras", ["seed"]);
  await wait(20);
  assert.equal(flow.step(), 1, "multiple choice waits for Next");
  flow.back();
  setInteractionModality("keyboard");
  flow.choose("database", ["sqlite"]);
  await wait(20);
  assert.equal(flow.step(), 0, "arrow keys pick without leaving");
  setInteractionModality("pointer");

  const { value: last } = make({ questions: [QUESTIONS[0]!], autoAdvanceDelay: 5 });
  last.choose("database", ["postgres"]);
  await wait(20);
  assert.equal(last.status(), "pending", "never submits by itself");

  const { value: off } = make({ questions: [{ ...QUESTIONS[0]!, autoAdvance: false }, QUESTIONS[1]!], autoAdvanceDelay: 5 });
  off.choose("database", ["postgres"]);
  await wait(20);
  assert.equal(off.step(), 0);

  const { value: gone, dispose } = make({ questions: QUESTIONS, autoAdvanceDelay: 5 });
  gone.choose("database", ["postgres"]);
  dispose();
  await wait(20);
  assert.equal(gone.step(), 0, "the timer ends with its owner");
});

test("approval: submit with an open question shows that question", () => {
  const { value: flow } = make({
    questions: QUESTIONS,
    defaultStep: 2,
    defaultAnswers: { database: { values: ["sqlite"] }, name: { values: [], custom: "Harbor" } },
  });
  flow.submit();
  assert.equal(flow.status(), "pending");
  assert.equal(flow.step(), 1);
});

test("approval: a promise keeps it submitting, blocks other actions, and a failure can be tried again", async () => {
  const calls: string[] = [];
  let fail = true;
  const seen: string[] = [];
  const { value: flow } = make({
    onStatusChange: (status) => seen.push(status),
    onApprove: async () => {
      calls.push("approve");
      await wait(5);
      if (fail) throw new Error("Lost connection");
    },
    onReject: () => void calls.push("reject"),
  });
  flow.approve();
  assert.equal(flow.status(), "submitting");
  assert.equal(flow.action(), "approve");
  flow.approve();
  flow.reject();
  assert.deepEqual(calls, ["approve"]);
  await wait(20);
  assert.equal(flow.status(), "pending");
  assert.equal((flow.error() as Error).message, "Lost connection");
  fail = false;
  flow.approve();
  assert.equal(flow.error(), undefined, "a new try clears the error");
  await wait(20);
  assert.equal(flow.status(), "approved");
  assert.deepEqual(seen, ["approved"]);
});

test("approval: actions settle to their result; a handler's own status wins", () => {
  const { value: rejected } = make();
  rejected.reject();
  assert.equal(rejected.status(), "rejected");
  const { value: changes } = make();
  changes.requestChanges();
  assert.equal(changes.status(), "changes-requested");
  const status = signal<import("../approval/index.tsx").ApprovalStatus>("pending");
  const { value: own } = make({ status, onApprove: () => status.set("rejected") });
  own.approve();
  assert.equal(own.status(), "rejected");
  status.set("pending");
  assert.equal(own.isSettled(), false, "a Signal can open it again");
});

test("approval: accessor props are read live and never written", () => {
  const step = signal(0);
  const asked: number[] = [];
  const { value: flow } = make({
    questions: QUESTIONS,
    step: () => step(),
    onStepChange: (next) => asked.push(next),
    defaultAnswers: { database: { values: ["sqlite"] } },
  });
  flow.next();
  assert.deepEqual(asked, [1]);
  assert.equal(flow.step(), 0);
  step.set(9);
  assert.equal(flow.step(), 2, "clamped to the last question");
});

test("approval: follow moves focus only when it was inside, and speaks a result once", async () => {
  document.body.innerHTML = `<button id="outside">x</button><div id="root" tabindex="-1">
    <div data-approval-question="database"><p id="t0" data-approval-focus tabindex="-1"></p></div>
    <div data-approval-question="extras"><p id="t1" data-approval-focus tabindex="-1"></p></div>
    <button id="next">Next</button></div>`;
  const root = document.getElementById("root")!;
  const spoken: string[] = [];
  const { value: flow, dispose } = createRoot(() => {
    const flow = createApproval({
      questions: QUESTIONS.slice(0, 2),
      defaultAnswers: { database: { values: ["sqlite"] }, extras: { values: ["seed"] } },
      announceStatus: (status) => (spoken.push(status), status),
    });
    effect(() => flow.follow(root));
    return flow;
  });
  assert.deepEqual(spoken, []);
  document.getElementById("outside")!.focus();
  flow.next();
  await wait();
  assert.equal(document.activeElement!.id, "outside", "focus elsewhere stays there");
  document.getElementById("next")!.focus();
  flow.back();
  await wait();
  assert.equal(document.activeElement!.id, "t0");
  flow.next();
  await wait();
  assert.equal(document.activeElement!.id, "t1");
  flow.next();
  await wait();
  assert.equal(document.activeElement!.id, "root");
  assert.deepEqual(spoken, ["answered"]);
  dispose();
});

test("approval: approve hands over its detail, undo asks again, a refused undo keeps the answer", async () => {
  const seen: unknown[] = [];
  let refuses = true;
  const { value: flow, dispose } = make({
    onApprove: (detail) => void seen.push(detail),
    onUndo: (status) => (seen.push(status), refuses ? Promise.reject(new Error("too late")) : undefined),
  });
  flow.approve("always");
  assert.equal(flow.status(), "approved");
  assert.equal(flow.actionDetail(), "always");
  flow.undo();
  await wait();
  assert.equal(flow.status(), "approved");
  assert.match(String(flow.error()), /too late/);
  refuses = false;
  flow.undo();
  assert.equal(flow.status(), "pending");
  assert.equal(flow.error(), undefined);
  flow.undo();
  assert.deepEqual(seen, ["always", "approved", "approved"], "nothing to take back while it asks");
  dispose();
});

test("approval: retry runs the action that failed, with the same detail", async () => {
  const seen: unknown[] = [];
  const { value: flow, dispose } = make({ onApprove: (detail) => (seen.push(detail), seen.length === 1 ? Promise.reject(new Error("offline")) : undefined) });
  flow.retry();
  assert.deepEqual(seen, [], "nothing was tried yet");
  flow.approve("once");
  await wait();
  assert.equal(flow.status(), "pending");
  flow.retry();
  assert.equal(flow.status(), "approved");
  assert.deepEqual(seen, ["once", "once"]);
  dispose();
});
