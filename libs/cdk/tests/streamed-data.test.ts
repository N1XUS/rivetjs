// `@rivetjs/cdk/streamed-data`: fields of an answer that is still being written, who hears of what, and streams that break.
import { describe, expect, it } from "vitest";
import { createRoot, effect } from "@rivetjs/reactivity";
import { streamedData, type StreamedBatch, type StreamedPatch } from "../streamed-data/index.tsx";

interface Answer {
  title: string;
  steps: { text: string; minutes: number }[];
}
const batches = (...all: StreamedPatch[][]): StreamedBatch[] =>
  all.map((patches, i) => ({ sequence: i + 1, patches, state: i === all.length - 1 ? "complete" : "streaming" }));
const parts = batches(
  [
    { op: "set", path: "", value: {} },
    { op: "status", path: "", value: "partial" },
  ],
  [
    { op: "set", path: "/title", value: "Sou" },
    { op: "status", path: "/title", value: "partial" },
  ],
  [
    { op: "append", path: "/title", value: "p" },
    { op: "status", path: "/title", value: "complete" },
  ],
  [
    { op: "set", path: "/steps", value: [] },
    { op: "set", path: "/steps/0", value: { text: "Cut" } },
  ],
  [{ op: "set", path: "/steps/0/minutes", value: 5 }],
  [],
);

describe("streamed data", () => {
  it("fields grow, say when they are finished, and only their own readers run", () => {
    createRoot(() => {
      const answer = streamedData<Answer>();
      const titles: unknown[] = [];
      let steps = 0;
      effect(() => void titles.push(answer.value("title")));
      effect(() => {
        answer.value("steps.0.minutes");
        steps++;
      });
      expect(answer.state()).toBe("idle");
      answer.apply(parts[0]!);
      answer.apply(parts[1]!);
      expect(answer.isComplete("title")).toBe(false);
      answer.apply(parts[2]!);
      expect(answer.isComplete("title")).toBe(true);
      expect(answer.isComplete()).toBe(false);
      expect(titles).toEqual([undefined, "Sou", "Soup"]);
      expect(steps).toBe(1);
      answer.apply(parts[3]!);
      answer.apply(parts[4]!);
      answer.apply(parts[5]!);
      expect(steps).toBe(2);
      expect(titles).toHaveLength(3);
      expect(answer.value()).toEqual({ title: "Soup", steps: [{ text: "Cut", minutes: 5 }] });
      expect(answer.isComplete("steps.0.minutes")).toBe(true);
    });
  });

  it("follows a source to its end; one that stops early is an error and keeps what came", async () => {
    const answer = streamedData<Answer>();
    expect(await answer.follow(parts)).toBe("complete");
    expect(await answer.follow(parts.slice(0, 3))).toBe("error");
    expect(answer.error()).toMatch(/cut off/);
    expect(answer.value("title")).toBe("Soup");
    // The rest, from where it broke. A batch that came before does not count twice.
    expect(await answer.follow(parts.slice(2), { continues: true })).toBe("complete");
    expect(answer.value("title")).toBe("Soup");
    expect(answer.error()).toBeUndefined();
  });

  it("stop aborts, a newer question wins over an older one", async () => {
    const answer = streamedData<Answer>();
    let signal: AbortSignal | undefined;
    const slow = async function* () {
      yield parts[0]!;
      yield parts[1]!;
      await new Promise((done) => setTimeout(done, 20));
      yield parts[2]!;
    };
    const first = answer.follow((asked) => ((signal = asked), slow()));
    await new Promise((done) => setTimeout(done, 5));
    answer.stop();
    expect(signal!.aborted).toBe(true);
    expect(answer.state()).toBe("stopped");
    expect(await first).toBe("stopped");
    expect(answer.value("title")).toBe("Sou");

    const second = answer.follow(slow());
    expect(await answer.follow(parts)).toBe("complete");
    expect(await second).toBe("stopped");
    expect(answer.value("title")).toBe("Soup");
  });

  it("a gap, a thrown source and a hostile key", async () => {
    const answer = streamedData<Answer>();
    expect(await answer.follow([parts[0]!, parts[2]!])).toBe("error");
    expect(answer.error()).toMatch(/batch 3 after 1/);
    const broken = () => Promise.reject(new Error("offline"));
    expect(await answer.follow(broken)).toBe("error");
    expect(answer.error()).toBe("offline");
    await answer.follow(batches([{ op: "set", path: "", value: {} }], [{ op: "set", path: "/__proto__/bad", value: 1 }]));
    expect(({} as { bad?: number }).bad).toBeUndefined();
  });

  it("an answer that is there from the start is complete", () => {
    const answer = streamedData<Answer>({ title: "Soup", steps: [] });
    expect(answer.isComplete("title")).toBe(true);
    expect(answer.state()).toBe("complete");
  });
});
