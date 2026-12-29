// Output of a command as data: lines out of chunks, colours, lines written over, bounds, streams.
import { test } from "vitest";
import assert from "node:assert/strict";
import { signal } from "@rivetjs/reactivity";
import { EMPTY_OUTPUT, lastLines, readOutput, streamOutput, writeOutput, type TerminalOutput } from "../terminal/index.tsx";

const texts = (output: TerminalOutput): string[] => output.lines.map((line) => line.text);
const inPieces = (text: string, size: number): TerminalOutput => {
  let output = EMPTY_OUTPUT;
  for (let i = 0; i < text.length; i += size) output = writeOutput(output, text.slice(i, i + size));
  return output;
};

test("terminal output: lines, with and without an end", () => {
  assert.deepEqual(texts(readOutput("a\nb")), ["a", "b"]);
  assert.deepEqual(texts(readOutput("a\nb\n")), ["a", "b"]);
  assert.deepEqual(texts(readOutput("a\r\n\r\nb\tc\r\n")), ["a", "", "b\tc"]);
  assert.deepEqual(texts(writeOutput(readOutput("a\nb"), "c\nd")), ["a", "bc", "d"]);
  assert.deepEqual(texts(writeOutput(readOutput("a\n"), "b")), ["a", "b"]);
});

test("terminal output: the old value is left alone", () => {
  const first = readOutput("a");
  writeOutput(first, "b\nc");
  assert.deepEqual(texts(first), ["a"]);
});

test("terminal output: colours are roles, also over lines, unknown codes are left out", () => {
  const output = readOutput("\x1b[32mok\x1b[0m  prices\n\x1b[1;31mno\nstill red\x1b[39m plain\n\x1b[38;5;9mred\x1b[38;2;1;2;3mown\x1b[m");
  assert.deepEqual(output.lines[0]!.spans, [{ text: "ok", tone: "success" }, { text: "  prices" }]);
  assert.deepEqual(output.lines[1]!.spans, [{ text: "no", tone: "danger", isStrong: true }]);
  assert.deepEqual(output.lines[2]!.spans, [
    { text: "still red", tone: "danger", isStrong: true },
    { text: " plain", isStrong: true },
  ]);
  assert.deepEqual(output.lines[3]!.spans, [
    { text: "red", tone: "danger", isStrong: true },
    { text: "own", isStrong: true },
  ]);
  assert.deepEqual(texts(readOutput("\x1b]0;title\x07a\x1b[2K\x1b[1Ab\x1b(Bc\x1b]8;;http://x\x1b\\link\x07")), ["abclink"]);
  assert.equal(readOutput("plain").lines[0]!.spans, undefined);
});

test("terminal output: a progress line is written over", () => {
  assert.deepEqual(texts(readOutput("10%\r50%\r100%\ndone")), ["100%", "done"]);
  assert.deepEqual(texts(readOutput("10%\r")), ["10%"]);
  assert.deepEqual(texts(writeOutput(readOutput("10%\r"), "50%")), ["50%"]);
  assert.deepEqual(texts(writeOutput(readOutput("ready\r"), "\nnext")), ["ready", "next"]);
});

test("terminal output: the same in pieces of any size", () => {
  const text = "a\r\n\x1b[1;33mwarn\x1b[0m b\r20%\r\x1b[38;5;196m30%\x1b[0m\n\x1b]0;t\x07end\x1b[31m!";
  const whole = readOutput(text).lines;
  for (let size = 1; size < text.length; size++) assert.deepEqual(inPieces(text, size).lines, whole, `pieces of ${size}`);
});

test("terminal output: bounded, and it knows how much is hidden", () => {
  let output = EMPTY_OUTPUT;
  for (let i = 0; i < 40; i++) output = writeOutput(output, `line ${i}\n`, { maxLines: 10 });
  assert.equal(output.lines.length, 10);
  assert.equal(output.hidden, 30);
  assert.equal(output.lines[0]!.text, "line 30");
  const much = readOutput(Array.from({ length: 5000 }, (_, i) => `line ${i}`).join("\n"), { maxLines: 100 });
  assert.equal(much.lines.length, 100);
  assert.equal(much.hidden, 4900);
  assert.equal(much.lines.at(-1)!.text, "line 4999");
  let wide = readOutput("x".repeat(50), { maxLineLength: 20 });
  assert.equal(wide.lines[0]!.text, `${"x".repeat(20)}…`);
  wide = writeOutput(wide, "more", { maxLineLength: 20 });
  assert.equal(wide.lines[0]!.text, `${"x".repeat(20)}…`);
  const cut = lastLines(["a", "b", { text: "c", tone: "danger" }], 4, 2);
  assert.deepEqual(cut, { lines: [{ text: "b" }, { text: "c", tone: "danger" }], hidden: 5 });
});

test("terminal output: a stream of bytes, no more than one write per picture", async () => {
  const bytes = new TextEncoder().encode("предел\n" + "tick\n".repeat(400));
  const target = signal<TerminalOutput>(EMPTY_OUTPUT);
  let writes = 0;
  const { set } = target;
  target.set = ((value: TerminalOutput) => (writes++, set.call(target, value))) as typeof set;
  const source = new ReadableStream<Uint8Array>({
    start(controller) {
      // Cut in the middle of a letter.
      for (let i = 0; i < bytes.length; i += 3) controller.enqueue(bytes.slice(i, i + 3));
      controller.close();
    },
  });
  await streamOutput(target, source);
  assert.equal(target().lines.length, 401);
  assert.equal(target().lines[0]!.text, "предел");
  assert.ok(writes < 60, `${writes} writes`);
});

test("terminal output: a letter that is cut at the very end leaves a mark", async () => {
  const cut = new TextEncoder().encode("ok é").slice(0, -1);
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(cut);
      controller.close();
    },
  });
  async function* pieces() {
    yield cut;
  }
  for (const source of [stream, pieces()]) {
    const target = signal<TerminalOutput>(EMPTY_OUTPUT);
    await streamOutput(target, source);
    assert.equal(target().lines[0]?.text, "ok \ufffd");
  }
});

test("terminal output: a stream that is stopped keeps what came and closes its source", async () => {
  const stop = new AbortController();
  const target = signal<TerminalOutput>(EMPTY_OUTPUT);
  let isClosed = false;
  const source = new ReadableStream<string>({
    start: (controller) => controller.enqueue("first\n"),
    cancel: () => void (isClosed = true),
  });
  const reading = streamOutput(target, source, { signal: stop.signal });
  await new Promise((resolve) => setTimeout(resolve, 40));
  stop.abort();
  await reading;
  assert.deepEqual(texts(target()), ["first"]);
  assert.ok(isClosed);
});
