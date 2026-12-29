// DOM suite of the parts for an agent at work: Terminal, DiffReview, Subagents, RunNotice, Checkpoint, AnswerVersions. State from outside,
// callbacks, own parts. No layout and no animations here: those are in libs/cdk/tests/{terminal,answer-versions}.browser.test.tsx.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
(window as unknown as { matchMedia: unknown }).matchMedia = (query: string) => ({ matches: query.includes("reduce") });
(globalThis as unknown as { matchMedia: unknown }).matchMedia = (window as unknown as { matchMedia: unknown }).matchMedia;
const { signal } = await import("@rivetjs/reactivity");
const { render, flush } = await import("@rivetjs/runtime/testing");
const { Terminal, useTerminal } = await import("../src/components/terminal/index.ts");
const { DiffReview, useDiffReview } = await import("../src/components/diff-review/index.ts");
const { Subagents, subagentsStatus, useSubagents } = await import("../src/components/subagents/index.ts");
const { RunNotice, useRunNotice } = await import("../src/components/run-notice/index.ts");
const { Checkpoint, useCheckpoint } = await import("../src/components/checkpoint/index.ts");
const { AnswerVersions, useAnswerVersions } = await import("../src/components/answer-versions/index.ts");
type Decisions = import("@rivetjs/cdk/diff-review").DiffDecisions;
type TerminalStatus = import("../src/components/terminal/index.ts").TerminalStatus;
type Subagent = import("../src/components/subagents/index.ts").Subagent;
type Reason = import("../src/components/run-notice/index.ts").RunNoticeReason;

afterEach(() => vi.useRealTimers());

const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const part = (container: ParentNode, slot: string) => container.querySelector<HTMLElement>(`[data-slot="${slot}"]`)!;
const parts = (container: ParentNode, slot: string) => [...container.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)];
/** The words that are shown, without the copy that is on its way out. */
const words = (element: Element) => (element.textContent ?? "").replace(/\s+/g, " ").trim();
const isOpen = (container: ParentNode, slot: string) => part(container, slot).getAttribute("aria-expanded") === "true";

/* ---------------------------------------------------------------------------------------------- Terminal */
test("terminal: a run that passes folds a moment later, one that fails stays open", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const status = signal<TerminalStatus>("running");
  const seen: boolean[] = [];
  const r = render(() => <Terminal command="npm test" output="one" status={status()} onExpandedChange={(open) => seen.push(open)} />);
  await settle();
  assert.equal(isOpen(r.container, "terminal-header"), true);
  status.set("passed");
  await settle();
  assert.equal(isOpen(r.container, "terminal-header"), true);
  vi.advanceTimersByTime(1000);
  await settle();
  assert.equal(isOpen(r.container, "terminal-header"), false);
  status.set("running");
  await settle();
  assert.equal(isOpen(r.container, "terminal-header"), true);
  status.set("failed");
  await settle();
  vi.advanceTimersByTime(5000);
  await settle();
  assert.equal(isOpen(r.container, "terminal-header"), true);
  assert.deepEqual(seen, [false, true]);
});

test("terminal: a press on the head in the meantime wins over folding by itself", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const status = signal<TerminalStatus>("running");
  const r = render(() => <Terminal output="one" status={status()} />);
  part(r.container, "terminal-header").click();
  part(r.container, "terminal-header").click();
  await settle();
  status.set("passed");
  await settle();
  vi.advanceTimersByTime(5000);
  await settle();
  assert.equal(isOpen(r.container, "terminal-header"), true);
});

test("terminal: isAutoFolding off, a two-way signal, a value that only the app changes", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const status = signal<TerminalStatus>("running");
  const open = signal(true);
  const r = render(() => (
    <>
      <div id="a">
        <Terminal isAutoFolding={false} output="one" status={status()} />
      </div>
      <div id="b">
        <Terminal isExpanded={open} output="one" status={status()} />
      </div>
      <div id="c">
        <Terminal isExpanded={true} output="one" status={status()} />
      </div>
    </>
  ));
  await settle();
  status.set("passed");
  await settle();
  vi.advanceTimersByTime(1000);
  await settle();
  const [a, b, c] = ["#a", "#b", "#c"].map((id) => r.container.querySelector(id)!);
  assert.deepEqual([isOpen(a!, "terminal-header"), isOpen(b!, "terminal-header"), isOpen(c!, "terminal-header")], [true, false, true]);
  assert.equal(open(), false);
  part(b!, "terminal-header").click();
  await settle();
  assert.equal(open(), true);
});

test("terminal: lines keep their element while others come and old ones go; the number counts on", async () => {
  const lines = signal(["a", "b", "c"]);
  const r = render(() => (
    <Terminal maxLines={3} output={lines()} status="running">
      <Terminal.Header />
      <Terminal.Output>
        {({ line, number }) => (
          <p>
            {number()} <Terminal.Line line={line()} />
          </p>
        )}
      </Terminal.Output>
    </Terminal>
  ));
  const rows = () => [...r.container.querySelectorAll("p")];
  const [, second] = rows();
  lines.set(["a", "b", "c", "d"]);
  await settle();
  assert.deepEqual(rows().map(words), ["2 b", "3 c", "4 d"]);
  assert.equal(rows()[0] === second, true);
  assert.equal(words(part(r.container, "terminal-hidden")), "1 earlier line hidden");
});

test("terminal: colours of the command are tones, and markup in it is text", () => {
  const r = render(() => <Terminal output={"\x1b[31mno\x1b[0m <b>bold</b>"} status="failed" />);
  const line = part(r.container, "terminal-line");
  assert.equal(line.querySelector("[data-tone=danger]")!.textContent, "no");
  assert.equal(line.querySelector("b"), null);
  assert.equal(line.textContent, "no <b>bold</b>");
});

test("terminal: the hook reads the state, and is refused outside", () => {
  const Own = () => <i>{`${useTerminal().title()} ${useTerminal().output().lines.length}`}</i>;
  const r = render(() => (
    <Terminal output={["a", "b"]} status="stopped">
      <Own />
    </Terminal>
  ));
  assert.equal(r.container.querySelector("i")!.textContent, "Stopped 2");
  assert.throws(() => render(() => <Own />), /useTerminal\(\) outside Terminal/);
});

/* ---------------------------------------------------------------------------------------------- DiffReview */
const BEFORE = "one\ntwo\nthree\nfour";
const AFTER = "one\nTWO\nthree\nfour\nfive";
const buttons = (container: ParentNode) => parts(container, "diff-review-actions").map((bar) => [...bar.querySelectorAll("button")]);

test("diff review: keep and undo, what is left, and the callbacks", async () => {
  const seen: string[] = [];
  const r = render(() => (
    <DiffReview
      after={AFTER}
      before={BEFORE}
      onDecide={(change, decision) => seen.push(`${change.id} ${decision}`)}
      onDecisionsChange={(all) => seen.push(JSON.stringify(all))}
    />
  ));
  assert.equal(words(part(r.container, "diff-review-count")), "2 to check");
  buttons(r.container)[0]!.at(-1)!.click();
  await settle();
  assert.equal(buttons(r.container).length, 1);
  assert.deepEqual(seen, ['{"change-2":"kept"}', "change-2 kept"]);
  buttons(r.container)[0]![0]!.click();
  await settle();
  assert.equal(words(part(r.container, "diff-review-count")), "One kept");
  assert.equal(part(r.container, "diff-review").dataset.settled, "true");
  const lines = parts(r.container, "diff-review-line");
  assert.deepEqual([...new Set(lines.map((line) => line.dataset.kind))], ["same"]);
  assert.deepEqual(
    lines.map((line) => line.querySelector("code")!.textContent),
    ["one", "TWO", "three", "four"],
  );
});

test("diff review: Ctrl+Z takes the last answer back, also one given to all", async () => {
  let api!: ReturnType<typeof useDiffReview>;
  const Spy = () => {
    api = useDiffReview();
    return null;
  };
  const r = render(() => (
    <DiffReview after={AFTER} before={BEFORE}>
      <DiffReview.Header />
      <DiffReview.Content />
      <Spy />
    </DiffReview>
  ));
  const undo = () => part(r.container, "diff-review").dispatchEvent(new KeyboardEvent("keydown", { key: "z", ctrlKey: true, bubbles: true, cancelable: true }));
  api.decide("change-2", "undone");
  api.decideRest("kept");
  await settle();
  assert.deepEqual([api.left(), api.kept(), api.total()], [0, 1, 2]);
  undo();
  await settle();
  assert.deepEqual(api.decisions(), { "change-2": "undone" });
  undo();
  await settle();
  assert.equal(api.left(), 2);
});

test("diff review: answers from outside, and a value the app does not change", async () => {
  const decisions = signal<Decisions>({});
  const r = render(() => (
    <>
      <div id="a">
        <DiffReview after={AFTER} before={BEFORE} decisions={decisions} />
      </div>
      <div id="b">
        <DiffReview after={AFTER} before={BEFORE} decisions={{}} />
      </div>
    </>
  ));
  const [a, b] = ["#a", "#b"].map((id) => r.container.querySelector(id)!);
  decisions.set({ "change-2": "kept", "change-5": "kept" });
  await settle();
  assert.equal(words(part(a!, "diff-review-count")), "Both kept");
  decisions.set({});
  await settle();
  assert.equal(buttons(a!).length, 2);
  buttons(b!)[0]![0]!.click();
  await settle();
  assert.equal(buttons(b!).length, 2);
});

test("diff review: the focus goes to the same button of the next change, then to the review", async () => {
  const r = render(() => <DiffReview after={AFTER} before={BEFORE} />);
  document.body.append(r.container);
  const [first, second] = buttons(r.container);
  first!.at(-1)!.focus();
  first!.at(-1)!.click();
  await settle();
  assert.equal(document.activeElement === second!.at(-1), true);
  second!.at(-1)!.click();
  await settle();
  assert.equal(document.activeElement === part(r.container, "diff-review"), true);
});

test("diff review: a press on a fold shows its lines", async () => {
  const text = (word: string) => Array.from({ length: 12 }, (_, i) => (i === 9 ? word : `line ${i}`)).join("\n");
  const r = render(() => <DiffReview after={text("new")} before={text("old")} context={1} />);
  const fold = part(r.container, "diff-review-fold");
  assert.equal(words(fold), "8 unchanged lines");
  fold.click();
  await settle();
  assert.equal(parts(r.container, "diff-review-fold").length, 0);
  assert.equal(parts(r.container, "diff-review-line").length, 13);
});

/* ---------------------------------------------------------------------------------------------- Subagents */
const HELPERS: Subagent[] = [
  { id: "a", name: "Flats", status: "running", detail: "Reading" },
  { id: "b", name: "Movers", status: "running" },
];
const withStatus = (...statuses: Subagent["status"][]): Subagent[] => HELPERS.map((helper, i) => ({ ...helper, status: statuses[i]! }));

test("subagents: how all of them stand", () => {
  const of = (...statuses: Subagent["status"][]) => subagentsStatus(statuses.map((status) => ({ status })));
  assert.deepEqual(
    [of(), of("pending", "done"), of("done", "running", "failed"), of("done", "failed", "waiting"), of("waiting", "pending"), of("done", "done")],
    ["pending", "pending", "running", "failed", "waiting", "done"],
  );
});

test("subagents: count, words and folding when all are done; a failed one keeps it open", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const agents = signal(HELPERS);
  const r = render(() => <Subagents agents={agents()} />);
  await settle();
  const row = part(r.container, "subagents-item");
  assert.equal(words(part(r.container, "subagents-title")), "Helpers at work");
  assert.match(words(row), /Flats.*Reading/);
  agents.set(withStatus("done", "failed"));
  await settle();
  vi.advanceTimersByTime(5000);
  await settle();
  assert.equal(words(part(r.container, "subagents-title")), "Needs you");
  assert.equal(isOpen(r.container, "subagents-header"), true);
  agents.set(withStatus("done", "running"));
  await settle();
  agents.set(withStatus("done", "done"));
  await settle();
  assert.equal(words(part(r.container, "subagents-title")), "Helpers finished");
  assert.equal(isOpen(r.container, "subagents-header"), true);
  vi.advanceTimersByTime(1600);
  await settle();
  assert.equal(isOpen(r.container, "subagents-header"), false);
  assert.equal(part(r.container, "subagents-item") === row, true);
});

test("subagents: try again is there for a failed one only, and says which", async () => {
  const seen: string[] = [];
  const agents = signal(withStatus("done", "failed"));
  const r = render(() => <Subagents agents={agents()} onRetry={(agent) => seen.push(agent.id)} />);
  document.body.append(r.container);
  const seats = () => parts(r.container, "subagents-item").map((item) => item.querySelector("button")!.parentElement!.hasAttribute("inert"));
  assert.deepEqual(seats(), [true, false]);
  parts(r.container, "subagents-item")[1]!.querySelector("button")!.click();
  assert.deepEqual(seen, ["b"]);
  assert.equal(document.activeElement === parts(r.container, "subagents-item")[1], true);
  agents.set(withStatus("done", "running"));
  await settle();
  assert.deepEqual(seats(), [true, true]);
});

test("subagents: own rows, one more helper, the hook", async () => {
  const agents = signal(HELPERS);
  const Sum = () => <em>{`${useSubagents().done()}/${useSubagents().total()}`}</em>;
  const r = render(() => (
    <Subagents agents={agents()}>
      <Subagents.List>{({ agent }) => <Subagents.Item action={<b>{agent().name.length}</b>} agent={agent()} />}</Subagents.List>
      <Sum />
    </Subagents>
  ));
  const first = part(r.container, "subagents-item");
  agents.set([{ id: "c", name: "Schools", status: "done" }, ...HELPERS]);
  await settle();
  assert.deepEqual(
    parts(r.container, "subagents-item").map((item) => item.querySelector("b")!.textContent),
    ["7", "5", "6"],
  );
  assert.equal(parts(r.container, "subagents-item")[1] === first, true);
  assert.equal(r.container.querySelector("em")!.textContent, "1/3");
});

/* ---------------------------------------------------------------------------------------------- RunNotice */
test("run notice: another reason in the same line, and the last words while it folds", async () => {
  const reason = signal<Reason | undefined>(undefined);
  const seen: string[] = [];
  const r = render(() => <RunNotice reason={reason()} until="14:05" onAction={(why) => seen.push(why)} />);
  const root = part(r.container, "run-notice");
  assert.equal(root.dataset.open, undefined);
  assert.equal(root.firstElementChild!.hasAttribute("inert"), true);
  reason.set("offline");
  await settle();
  assert.equal(words(part(r.container, "run-notice-text")), "Connection lost");
  part(r.container, "run-notice-action").click();
  reason.set("restored");
  await settle();
  assert.equal(words(part(r.container, "run-notice-text")), "Connected again");
  assert.equal(part(r.container, "run-notice-action").parentElement!.hasAttribute("inert"), true);
  reason.set("limit");
  await settle();
  assert.equal(words(part(r.container, "run-notice-text")), "Limit reached until 14:05");
  assert.equal(part(r.container, "run-notice-action").parentElement!.hasAttribute("inert"), true);
  reason.set(undefined);
  await settle();
  assert.equal(root.dataset.open, undefined);
  assert.equal(words(part(r.container, "run-notice-text")), "Limit reached until 14:05");
  part(r.container, "run-notice-action").click();
  assert.deepEqual(seen, ["offline"]);
});

test("run notice: the focus does not fall out of the page with the button", async () => {
  const reason = signal<Reason | undefined>("stopped");
  const r = render(() => <RunNotice reason={reason()} onAction={() => reason.set(undefined)} />);
  document.body.append(r.container);
  await settle();
  const button = part(r.container, "run-notice-action");
  button.focus();
  button.click();
  await settle();
  assert.equal(document.activeElement === part(r.container, "run-notice"), true);
});

test("run notice: own words, own button, the hook", async () => {
  const seen: string[] = [];
  const Own = () => {
    const { act, actionLabel, reason, text } = useRunNotice();
    return <button id="own" onClick={act}>{`${reason()} ${text()} ${actionLabel()}`}</button>;
  };
  const r = render(() => (
    <RunNotice labels={{ failed: "No answer", actions: { failed: "Once more" } }} reason="failed" onAction={(why) => seen.push(why)}>
      <Own />
      <RunNotice.Action onPress={() => seen.push("mine")}>Report</RunNotice.Action>
    </RunNotice>
  ));
  const own = r.container.querySelector<HTMLElement>("#own")!;
  assert.equal(own.textContent, "failed No answer Once more");
  own.click();
  part(r.container, "run-notice-action").click();
  assert.deepEqual(seen, ["failed", "mine"]);
});

/* ---------------------------------------------------------------------------------------------- Checkpoint */
test("checkpoint: back and again, by itself, by a signal, and only by the app", async () => {
  const isBack = signal(false);
  const seen: boolean[] = [];
  const r = render(() => (
    <>
      <div id="a">
        <Checkpoint count={2} time="14:02" onBackChange={(back) => seen.push(back)}>
          <Checkpoint.Line />
          <Checkpoint.Later>later</Checkpoint.Later>
        </Checkpoint>
      </div>
      <div id="b">
        <Checkpoint isBack={isBack} />
      </div>
      <div id="c">
        <Checkpoint isBack={false} time="14:02" />
      </div>
    </>
  ));
  const [a, b, c] = ["#a", "#b", "#c"].map((id) => r.container.querySelector(id)!);
  for (const box of [a!, b!, c!]) part(box, "checkpoint-action").click();
  await settle();
  assert.equal(words(part(a!, "checkpoint-text")), "2 messages set aside");
  assert.equal(words(part(a!, "checkpoint-action")), "Bring back");
  assert.equal(part(a!, "checkpoint-later").hasAttribute("inert"), true);
  assert.equal(part(a!, "checkpoint-later").textContent, "later");
  assert.equal(isBack(), true);
  assert.equal(words(part(b!, "checkpoint-text")), "Later messages set aside");
  assert.equal(words(part(c!, "checkpoint-text")), "Saved at 14:02");
  part(a!, "checkpoint-action").click();
  isBack.set(false);
  await settle();
  assert.equal(part(a!, "checkpoint-later").hasAttribute("inert"), false);
  assert.equal(words(part(b!, "checkpoint-text")), "Saved");
  assert.deepEqual(seen, [true, false]);
});

test("checkpoint: a moment in the time zone it is given, and the hook", async () => {
  const Own = () => {
    const { goBack, isBack, text } = useCheckpoint();
    return <button id="own" onClick={goBack}>{`${isBack()} ${text()}`}</button>;
  };
  const r = render(() => (
    <Checkpoint labels={{ aside: (count) => `${count} away` }} count={1} time={Date.UTC(2027, 2, 15, 14, 2)} timeZone="Europe/Kyiv">
      <Own />
    </Checkpoint>
  ));
  const own = r.container.querySelector<HTMLElement>("#own")!;
  assert.match(own.textContent!, /false Saved at 4:02/);
  own.click();
  await settle();
  assert.equal(own.textContent, "true 1 away");
});

/* ---------------------------------------------------------------------------------------------- AnswerVersions */
const TEXTS = ["first", "second", "third"];

test("answer versions: the last one is shown, the arrows stop at both ends", async () => {
  const seen: number[] = [];
  const r = render(() => (
    <AnswerVersions count={3} onIndexChange={(index) => seen.push(index)}>
      {(index) => TEXTS[index()]}
    </AnswerVersions>
  ));
  const [back, next] = part(r.container, "answer-versions-pager").querySelectorAll("button");
  const content = part(r.container, "answer-versions-content");
  assert.equal(content.textContent, "third");
  assert.equal(next!.disabled, true);
  back!.click();
  await settle();
  back!.click();
  await settle();
  assert.equal(content.textContent, "first");
  assert.equal(back!.disabled, true);
  next!.click();
  await settle();
  assert.equal(words(part(r.container, "answer-versions-count")), "2 of 3");
  assert.deepEqual(seen, [1, 0, 1]);
  assert.equal(part(r.container, "answer-versions-again"), null);
});

test("answer versions: one more is asked for, waits, and is shown when the app shows it", async () => {
  const answers = signal(["first"]);
  const index = signal(0);
  const isPending = signal(false);
  let asked = 0;
  const r = render(() => (
    <AnswerVersions count={answers().length} index={index} isPending={isPending()} onAgain={() => (asked++, isPending.set(true))}>
      {(shown) => answers()[shown()] || "Writing"}
    </AnswerVersions>
  ));
  assert.equal(part(r.container, "answer-versions-pager").hidden, true);
  const again = part(r.container, "answer-versions-again") as HTMLButtonElement;
  again.click();
  await settle();
  again.click();
  assert.equal(asked, 1);
  answers.set(["first", ""]);
  index.set(1);
  await settle();
  assert.equal(part(r.container, "answer-versions-content").textContent, "Writing");
  answers.set(["first", "more"]);
  isPending.set(false);
  await settle();
  assert.equal(part(r.container, "answer-versions-content").textContent, "more");
  assert.equal(part(r.container, "answer-versions-pager").hidden, false);
  assert.equal(again.disabled, false);
});

test("answer versions: own row, an index the app holds, one that is out of range", async () => {
  const Own = () => {
    const { count, index, previous } = useAnswerVersions();
    return <button id="own" onClick={previous}>{`${index()} of ${count()}`}</button>;
  };
  const seen: number[] = [];
  const r = render(() => (
    <AnswerVersions count={3} index={9} onIndexChange={(index) => seen.push(index)}>
      <AnswerVersions.Content>{(index) => <p>{TEXTS[index()]}</p>}</AnswerVersions.Content>
      <Own />
    </AnswerVersions>
  ));
  const own = r.container.querySelector<HTMLElement>("#own")!;
  assert.equal(own.textContent, "2 of 3");
  own.click();
  await settle();
  assert.equal(own.textContent, "2 of 3");
  assert.deepEqual(seen, [1]);
  assert.equal(r.container.querySelector("p")!.textContent, "third");
});

test("a stylesheet module that is imported for its css alone is listed as a side effect (a production build drops it otherwise)", () => {
  const dir = new URL("../styles/src/components/", import.meta.url);
  const { sideEffects } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")) as { sideEffects: string[] };
  const bare = readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".styles.ts"))
    .flatMap((file) => [...readFileSync(new URL(file, dir), "utf8").matchAll(/^import "\.\.\/(.+\.styles\.)ts";$/gm)].map((match) => match[1]!));
  assert.ok(bare.includes("run-mark/run-mark.styles."));
  assert.deepEqual(
    bare.filter((file) => !sideEffects.includes(`./styles/src/components/${file}*`)),
    [],
  );
});
