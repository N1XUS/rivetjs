// `ChatTool` in happy-dom while its answer arrives: what stands in the page stays there, and a fold by hand is respected.
import { test } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

installOverlayDom();

const { render } = await import("@rivetjs/runtime/testing");
const { signal } = await import("@rivetjs/reactivity");
const { ChatTool } = await import("../src/components/chat-tool/index.ts");
type State = import("../src/components/chat-tool/index.ts").ChatToolState;

const flush = () => new Promise((r) => setTimeout(r, 20));
const mount = (view: () => unknown) => {
  const r = render(view as never);
  document.body.append(r.container);
  const one = (selector: string) => r.container.querySelector<HTMLElement>(selector);
  return {
    one,
    all: (selector: string) => [...r.container.querySelectorAll<HTMLElement>(selector)],
    end: () => (r.unmount(), (r.container as HTMLElement).remove()),
  };
};

test("chat-tool: parts stay the same elements from the first letter of the input to the result", async () => {
  const state = signal<State>("input-streaming");
  const args = signal('{ "city"');
  const title = signal("Asks for the forecast");
  const detail = signal<string | undefined>(undefined);
  const facts = signal([{ label: "City", value: "Vis" }]);
  const { one, all, end } = mount(() => (
    <ChatTool state={state()} title={title()} detail={detail()} argsText={args()} facts={facts()} output={{ days: 3 }} errorText="No answer." defaultExpanded />
  ));
  const names = ["trigger", "title", "detail", "status-icon", "content", "facts", "args"].map((name) => `[data-slot=chat-tool-${name}]`);
  const before = names.map(one);
  const mark = one(".run-mark");
  const fact = one("dl > div");
  assert.ok(before.every(Boolean) && mark && fact);

  args.set('{ "city": "Vis" }');
  facts.set([...facts(), { label: "Days", value: "3" }]);
  await flush();
  assert.equal(all("dl > div").length, 2);
  state.set("input-available");
  await flush();
  assert.equal(one("[data-slot=chat-tool-result]"), null);
  title.set("Asked for the forecast");
  detail.set("0.4 s");
  state.set("output-available");
  await flush();
  const result = one("[data-slot=chat-tool-result]");
  assert.match(result!.textContent!, /"days": 3/);
  facts.set([{ label: "Town", value: "Komiža" }]);
  await flush();
  assert.equal(all("dl > div").length, 1);
  assert.equal(one("dl")!.textContent, "TownKomiža");
  assert.ok(one("dl > div") === fact, "a row is filled again, not made anew");
  names.forEach((name, i) => assert.ok(one(name) === before[i], `${name} is the same element`));
  assert.ok(one(".run-mark") === mark);
  assert.ok(one("[data-slot=chat-tool-result]") === result);

  state.set("output-error");
  await flush();
  assert.equal(one("[data-slot=chat-tool-result]"), null);
  assert.equal(one("[role=alert]")!.textContent, "No answer.");
  end();
});

test("chat-tool: the input and the result are written further as they arrive", async () => {
  const args = signal('{ "ci');
  const output = signal<unknown>({ days: 3 });
  const { one, end } = mount(() => <ChatTool state="output-available" title="Forecast" argsText={args()} output={output()} defaultExpanded />);
  const code = (part: string) => one(`[data-slot=chat-tool-${part}] pre code`)!.textContent;
  const region = one("[data-slot=chat-tool-args] [role=region]");
  assert.equal(code("args"), '{ "ci');
  args.set('{ "city": "Vis" }');
  output.set({ days: 5 });
  await flush();
  assert.equal(code("args"), '{ "city": "Vis" }');
  assert.match(code("result")!, /"days": 5/);
  assert.ok(one("[data-slot=chat-tool-args] [role=region]") === region, "only the letters change");
  end();
});

test("chat-tool: a Signal follows question and answer, an accessor is only told", async () => {
  const state = signal<State>("input-available");
  const open = signal(false);
  const fixed = signal(false);
  const told: string[] = [];
  const { all, end } = mount(() => (
    <>
      <ChatTool state={state()} isExpanded={open} onExpandedChange={(next) => told.push(`signal ${next}`)} />
      <ChatTool state={state()} isExpanded={() => fixed()} onExpandedChange={(next) => told.push(`accessor ${next}`)} />
      <ChatTool state={state()} isAutoFolding={false} onExpandedChange={(next) => told.push(`off ${next}`)} />
    </>
  ));
  const opened = () => all("[data-slot=chat-tool-trigger]").map((trigger) => trigger.getAttribute("aria-expanded"));
  state.set("requires-action");
  await flush();
  assert.equal(open(), true);
  assert.deepEqual(opened(), ["true", "false", "false"]);
  assert.deepEqual(told, ["signal true", "accessor true"]);
  assert.equal(all("[data-slot=chat-tool-approval]").length, 3);
  state.set("output-denied");
  await flush();
  assert.equal(open(), false);
  assert.deepEqual(told, ["signal true", "accessor true", "signal false"], "the closed one has nothing to fold");
  assert.equal(all("[data-slot=chat-tool-approval]").length, 3, "the question stays and folds by itself");
  end();
});

test("chat-tool: folded by hand before the answer, focus elsewhere: neither moves", async () => {
  const state = signal<State>("requires-action");
  const told: boolean[] = [];
  const { one, end } = mount(() => (
    <>
      <ChatTool state={state()} title="Delete?" onExpandedChange={(next) => told.push(next)} />
      <input id="own" />
    </>
  ));
  const trigger = one("[data-slot=chat-tool-trigger]")!;
  assert.equal(trigger.getAttribute("aria-expanded"), "true");
  trigger.click();
  await flush();
  assert.equal(trigger.getAttribute("aria-expanded"), "false");
  one("#own")!.focus();
  state.set("input-available");
  await flush();
  assert.deepEqual(told, [false]);
  assert.equal(document.activeElement === one("#own"), true);
  assert.equal(one("[data-chat-tool]")!.hasAttribute("data-live"), true);
  state.set("output-available");
  await flush();
  assert.deepEqual(told, [false], "done after an answer opens nothing");
  end();
});

test("chat-tool: parts outside a ChatTool draw themselves with our words", () => {
  const { one, end } = mount(() => (
    <>
      <ChatTool.StatusIcon />
      <ChatTool.Args input={undefined} />
      <ChatTool.Error />
      <ChatTool.Approval>Really?</ChatTool.Approval>
    </>
  ));
  assert.equal(one("[role=img]")!.getAttribute("aria-label"), "Running");
  assert.equal(one("[role=alert]")!.textContent, "The tool call failed.");
  assert.equal(one("[data-slot=chat-tool-approval]")!.textContent, "Really?RejectApprove");
  assert.equal(one("[data-slot=chat-tool-approval]")!.closest("[inert]"), null);
  end();
});
