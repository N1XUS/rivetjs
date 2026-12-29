// `Terminal` in happy-dom while its command runs: what stands in the page stays there, and what comes in between is respected.
import { afterEach, test, vi } from "vitest";
import assert from "node:assert/strict";
import { installOverlayDom } from "./install-overlay-dom.ts";

const window = installOverlayDom();
const reduced = (query: string) => ({ matches: query.includes("reduce") });
(window as unknown as { matchMedia: unknown }).matchMedia = reduced;
(globalThis as unknown as { matchMedia: unknown }).matchMedia = reduced;
const { signal } = await import("@rivetjs/reactivity");
const { render, flush } = await import("@rivetjs/runtime/testing");
const { EMPTY_OUTPUT, writeOutput } = await import("@rivetjs/cdk/terminal");
const { Terminal } = await import("../src/components/terminal/index.ts");
type Status = import("../src/components/terminal/index.ts").TerminalStatus;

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

test("terminal: text that grows fills the rows that are there, colours included", async () => {
  const output = signal(writeOutput(EMPTY_OUTPUT, "a\n10%"));
  const { all } = mount(() => <Terminal output={output()} />);
  const [first, second] = all("terminal-line");
  output.set(writeOutput(output(), "\r\x1b[3"));
  output.set(writeOutput(output(), "2mok\x1b[0m done\nnext"));
  await settle();
  assert.deepEqual(
    all("terminal-line").map((line) => line.textContent),
    ["a", "ok done", "next"],
  );
  assert.ok(all("terminal-line")[0] === first && all("terminal-line")[1] === second);
  assert.equal(second!.querySelector("[data-tone=success]")!.textContent, "ok");
});

test("terminal: words, command, time and size of the window are live, and the parts stay the same elements", async () => {
  const status = signal<Status>("running");
  const title = signal<string | undefined>(undefined);
  const command = signal("npm test");
  const duration = signal<number | undefined>(undefined);
  const labels = signal({});
  const rows = signal(5);
  const most = signal(3);
  const { one, all } = mount(() => (
    <Terminal
      command={command()}
      duration={duration()}
      isAutoFolding={false}
      labels={labels()}
      maxLines={most()}
      output={["a", "b", "c", "d"]}
      status={status()}
      title={title()}
      visibleLines={rows()}
    />
  ));
  const names = ["terminal", "terminal-header", "terminal-mark", "terminal-title", "terminal-command", "terminal-duration", "terminal-output"];
  const before = names.map(one);
  const view = one("terminal-output");
  assert.equal(view.dataset.over, undefined);
  assert.equal(view.style.getPropertyValue("--terminal-lines"), "4");
  assert.equal(one("terminal-duration").textContent, "");

  status.set("failed");
  command.set("npm run all");
  duration.set(61_900);
  rows.set(2);
  most.set(10);
  await settle();
  assert.equal(one("terminal-title").dataset.words, "Failed");
  assert.equal(one("terminal-mark").dataset.status, "failed");
  assert.equal(one("terminal-command").textContent, "npm run all");
  assert.equal(one("terminal-duration").textContent, "1 min 1 s");
  assert.equal(all("terminal-hidden").length, 0);
  assert.equal(view.dataset.over, "true");
  assert.equal(view.style.getPropertyValue("--terminal-rows"), "2");

  labels.set({ failed: "Kaputt", output: "Ausgabe", duration: (time: number) => `${time} ms` });
  await settle();
  assert.equal(one("terminal-title").dataset.words, "Kaputt");
  assert.equal(view.getAttribute("aria-label"), "Ausgabe");
  assert.equal(one("terminal-duration").textContent, "61900 ms");
  title.set("One test failed");
  await settle();
  assert.equal(one("terminal-title").dataset.words, "One test failed");
  names.forEach((name, i) => assert.ok(one(name) === before[i], `${name} is the same element`));
});

test("terminal: it does not fold when it runs again before that, or while somebody is in the output", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const status = signal<Status>("running");
  const { one } = mount(() => <Terminal output="one" status={status()} />);
  const isOpen = () => one("terminal-header").getAttribute("aria-expanded") === "true";
  const go = async (next: Status, time: number) => {
    status.set(next);
    await settle();
    vi.advanceTimersByTime(time);
    await settle();
  };
  await go("passed", 800);
  await go("running", 2000);
  assert.equal(isOpen(), true);
  one("terminal-output").focus();
  await go("passed", 2000);
  assert.equal(isOpen(), true);
  one("terminal-output").blur();
  await go("running", 0);
  await go("passed", 890);
  assert.equal(isOpen(), true);
  vi.advanceTimersByTime(20);
  await settle();
  assert.equal(isOpen(), false);
});
