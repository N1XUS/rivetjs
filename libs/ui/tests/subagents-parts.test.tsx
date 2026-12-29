// `Subagents` and `Checkpoint` in happy-dom while the app changes what they show: rows and parts stay, words go on, answers reach the app.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const reduced = (query: string) => ({ matches: query.includes("reduce") });
(window as unknown as { matchMedia: unknown }).matchMedia = reduced;
(globalThis as unknown as { matchMedia: unknown }).matchMedia = reduced;
const { signal } = await import("@rivetjs/reactivity");
const { render, flush } = await import("@rivetjs/runtime/testing");
const { Subagents } = await import("../src/components/subagents/index.ts");
const { Checkpoint } = await import("../src/components/checkpoint/index.ts");
type Subagent = import("../src/components/subagents/index.ts").Subagent;

afterEach(() => vi.useRealTimers());
const settle = async () => {
  for (let i = 0; i < 6; i++) await flush();
};
const mount = (view: () => unknown) => {
  const { container } = render(view as never);
  document.body.append(container);
  const all = (slot: string) => [...container.querySelectorAll<HTMLElement>(`[data-slot="${slot}"]`)];
  return { container, all, one: (slot: string) => all(slot)[0]! };
};
const FLATS: Subagent = { id: "flats", name: "Flats", status: "running", detail: "Reading" };
const MOVERS: Subagent = { id: "movers", name: "Movers", status: "pending" };

test("subagents: a row keeps its element while its words grow, its place changes and others come and go", async () => {
  const agents = signal<Subagent[]>([FLATS, MOVERS]);
  const text = signal("one");
  const { all, one, container } = mount(() => (
    <Subagents agents={agents()}>
      <Subagents.Header />
      <Subagents.List>
        {({ agent }) => (
          <Subagents.Item agent={agent()} action={() => <b>{`${agent().name} ${text().length}`}</b>}>
            <i>{text()}</i>
          </Subagents.Item>
        )}
      </Subagents.List>
    </Subagents>
  ));
  const [flats, movers] = all("subagents-item");
  const words = flats!.querySelector("i");
  text.set("one two");
  agents.set([MOVERS, { ...FLATS, status: "done", detail: "3 fit" }, { ...MOVERS, id: "new", status: "waiting" }]);
  await settle();
  assert.equal(all("subagents-item").length, 3);
  assert.ok(all("subagents-item")[0] === movers && all("subagents-item")[1] === flats);
  assert.ok(flats!.querySelector("i") === words);
  assert.equal(words!.textContent, "one two");
  assert.equal(flats!.querySelector("b")!.textContent, "Flats 7");
  assert.equal(flats!.dataset.status, "done");
  assert.equal(flats!.querySelector<HTMLElement>("[data-words]")!.dataset.words, "3 fit");
  assert.equal(movers!.querySelector<HTMLElement>("[data-words]")!.dataset.words, "Not started");
  assert.equal(one("subagents-title").querySelector<HTMLElement>("[data-words]")!.dataset.words, "Needs you");
  assert.equal(one("subagents-count").textContent, "1 of 3");
  agents.set([FLATS]);
  await settle();
  assert.deepEqual(
    all("subagents-item").map((row) => row === flats),
    [true],
  );
  assert.equal(container.querySelector("[data-slot=subagents]")!.getAttribute("data-status"), "running");
});

test("subagents: trying again hands out the helper as it is now, and the focus stays at its row", async () => {
  const agents = signal<Subagent[]>([FLATS]);
  const seen: string[] = [];
  const { one, container } = mount(() => (
    <Subagents
      agents={agents()}
      onRetry={(agent) => {
        seen.push(`${agent.id} ${agent.detail}`);
        agents.set([FLATS]);
      }}
    />
  ));
  const button = container.querySelector<HTMLElement>("li button")!;
  const place = button.parentElement!;
  assert.equal(place.hasAttribute("inert"), true);
  agents.set([{ ...FLATS, status: "failed", detail: "No answer" }]);
  await settle();
  assert.equal(place.hasAttribute("inert"), false);
  assert.equal(place.dataset.open, "true");
  button.focus();
  button.click();
  await settle();
  assert.deepEqual(seen, ["flats No answer"]);
  assert.equal(place.hasAttribute("inert"), true);
  assert.ok(document.activeElement === one("subagents-item"));
  const without = mount(() => <Subagents agents={[{ ...FLATS, status: "failed" }]} />);
  assert.equal(without.container.querySelector("li button"), null);
  assert.equal(without.one("subagents-item").hasAttribute("tabindex"), false);
});

test("subagents: it folds only when all are done, not when one is sent again in the meantime", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const agents = signal<Subagent[]>([FLATS, MOVERS]);
  const seen: boolean[] = [];
  const { one } = mount(() => <Subagents agents={agents()} onExpandedChange={(isOpen) => seen.push(isOpen)} />);
  const go = async (flats: Subagent["status"], movers: Subagent["status"], time: number) => {
    agents.set([
      { ...FLATS, status: flats },
      { ...MOVERS, status: movers },
    ]);
    await settle();
    vi.advanceTimersByTime(time);
    await settle();
  };
  await go("done", "failed", 5000);
  await go("done", "waiting", 5000);
  await go("done", "done", 1400);
  await go("running", "done", 5000);
  assert.deepEqual(seen, []);
  await go("done", "done", 1600);
  assert.deepEqual(seen, [false]);
  assert.equal(one("subagents-header").getAttribute("aria-expanded"), "false");
  await go("running", "done", 0);
  assert.deepEqual(seen, [false, true]);
});

test("checkpoint: messages grow while they are set aside, words are live, the button and its focus stay", async () => {
  const text = signal("one");
  const count = signal(1);
  const labels = signal({});
  const { one } = mount(() => (
    <Checkpoint count={count()} labels={labels()} time="14:02">
      <Checkpoint.Line />
      <Checkpoint.Later>
        <p>{text()}</p>
      </Checkpoint.Later>
    </Checkpoint>
  ));
  const words = (slot: string) => one(slot).querySelector<HTMLElement>("[data-words]")!.dataset.words;
  const button = one("checkpoint-action");
  const message = one("checkpoint-later").querySelector("p");
  button.focus();
  button.click();
  await settle();
  assert.equal(one("checkpoint").dataset.back, "true");
  assert.equal(words("checkpoint-text"), "1 message set aside");
  text.set("one two");
  count.set(2);
  labels.set({ bringBack: "Zurückholen" });
  await settle();
  assert.equal(words("checkpoint-text"), "2 messages set aside");
  assert.equal(words("checkpoint-action"), "Zurückholen");
  assert.ok(one("checkpoint-later").querySelector("p") === message);
  assert.equal(message!.textContent, "one two");
  assert.ok(one("checkpoint-action") === button && document.activeElement === button);
  button.click();
  await settle();
  assert.equal(one("checkpoint").dataset.back, undefined);
  assert.equal(one("checkpoint-later").hasAttribute("inert"), false);
});

test("checkpoint: an app that fails to go back leaves everything as it is, and a press of its own replaces ours", async () => {
  const asked: boolean[] = [];
  const { one } = mount(() => <Checkpoint isBack={() => false} time="14:02" onBackChange={(isBack) => asked.push(isBack)} />);
  one("checkpoint-action").click();
  one("checkpoint-action").click();
  await settle();
  assert.deepEqual(asked, [true, true]);
  assert.equal(one("checkpoint").dataset.back, undefined);
  let presses = 0;
  const own = mount(() => (
    <Checkpoint>
      <Checkpoint.Action onPress={() => presses++}>Go</Checkpoint.Action>
    </Checkpoint>
  ));
  own.one("checkpoint-action").click();
  await settle();
  assert.equal(presses, 1);
  assert.equal(own.one("checkpoint").dataset.back, undefined);
});
