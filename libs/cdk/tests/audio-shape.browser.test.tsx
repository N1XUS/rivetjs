// `createAudioShape` in Chromium with real decoding: bars and length of a file, one read per file, two at a time, limits, a source
// that changes while the first one loads.
import { createRoot, signal } from "@rivetjs/reactivity";
import { afterEach, expect, it, vi } from "vitest";
import { createAudioShape, getAudioShape } from "../voice/index.ts";

/** One second of a tone that is silent in its first half. */
const tone = (loudness = 0.8, rate = 8000): Blob => {
  const view = new DataView(new ArrayBuffer(44 + rate * 2));
  const text = (at: number, value: string) => [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + rate * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, rate * 2, true);
  for (let i = rate / 2; i < rate; i++) view.setInt16(44 + i * 2, Math.sin(i * 0.5) * loudness * 32_767, true);
  return new Blob([view], { type: "audio/wav" });
};
const readerOf = (source: string | Blob | undefined, maxBytes?: number) => createAudioShape({ source: () => source, maxBytes });

afterEach(() => vi.unstubAllGlobals());

it("reads loudness and length", async () => {
  const { peaks, duration } = await getAudioShape(tone(), 4);
  expect(peaks[0]).toBeLessThan(0.05);
  expect(peaks[3]).toBeGreaterThan(0.9);
  expect(duration).toBeCloseTo(1, 1);
});

it("tells what it is doing", async () => {
  const reader = readerOf(tone());
  expect(reader.status()).toBe("idle");
  reader.load();
  expect(reader.status()).toBe("loading");
  await vi.waitFor(() => expect(reader.status()).toBe("ready"));
  expect(reader.shape()!.peaks).toHaveLength(96);
  const none = readerOf(undefined);
  none.load();
  expect(none.status()).toBe("idle");
});

it("reads an address once, two files at a time", async () => {
  let open = 0;
  let most = 0;
  const fetched: string[] = [];
  vi.stubGlobal("fetch", async (url: string) => {
    fetched.push(url);
    most = Math.max(most, ++open);
    await new Promise((resolve) => setTimeout(resolve, 20));
    open--;
    return new Response(tone());
  });
  const readers = ["/1", "/2", "/3", "/4", "/1"].map((url) => readerOf(url));
  readers.forEach((reader) => reader.load());
  await vi.waitFor(() => expect(readers.every((reader) => reader.status() === "ready")).toBe(true));
  expect(fetched).toEqual(["/1", "/2", "/3", "/4"]);
  expect(most).toBe(2);
});

it("leaves large files alone, and tries a failed one again", async () => {
  const large = readerOf(tone(), 1000);
  large.load();
  await vi.waitFor(() => expect(large.status()).toBe("failed"));
  let calls = 0;
  let cancelled = false;
  vi.stubGlobal("fetch", async () => {
    calls++;
    if (calls === 1) return new Response(null, { status: 404 });
    if (calls === 2) return new Response(new ReadableStream({ cancel: () => void (cancelled = true) }), { headers: { "content-length": "99999999" } });
    return new Response(tone());
  });
  for (const expected of ["failed", "failed", "ready"]) {
    const reader = readerOf("/again");
    reader.load();
    await vi.waitFor(() => expect(reader.status()).toBe(expected));
  }
  expect(calls).toBe(3);
  expect(cancelled).toBe(true);
});

it("forgets a recording that was replaced while it loaded", async () => {
  await createRoot(async () => {
    const source = signal<Blob | undefined>(tone(0.2));
    const reader = createAudioShape({ source });
    const stop = reader.load();
    stop();
    source.set(undefined);
    reader.load();
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(reader.status()).toBe("idle");
    expect(reader.shape()).toBeUndefined();
  });
});

it("stops a file without a length at the limit, and one nobody shows any more", async () => {
  const cancelled: string[] = [];
  const endless = (url: string) =>
    new Response(new ReadableStream({ pull: (sink) => sink.enqueue(new Uint8Array(4000)), cancel: () => void cancelled.push(url) }));
  vi.stubGlobal("fetch", async (url: string) => endless(url));
  const large = readerOf("/radio", 10_000);
  large.load();
  await vi.waitFor(() => expect(large.status()).toBe("failed"));
  expect(cancelled).toEqual(["/radio"]);

  const signals = new Map<string, AbortSignal>();
  vi.stubGlobal("fetch", (url: string, { signal }: RequestInit) => {
    signals.set(url, signal!);
    if (url === "/last") return Promise.resolve(new Response(tone()));
    return new Promise((_, reject) => signal!.addEventListener("abort", () => reject(signal!.reason)));
  });
  const slow = ["/s1", "/s2", "/s3"].map((url) => readerOf(url));
  const [first, second, third] = slow.map((reader) => reader.load());
  const again = readerOf("/s1");
  const leave = again.load();
  const last = readerOf("/last");
  last.load();
  await vi.waitFor(() => expect([...signals.keys()]).toEqual(["/s1", "/s2"]));
  first!();
  third!();
  // Drawn again at once: goes on.
  second!();
  slow[1]!.load();
  await new Promise((resolve) => setTimeout(resolve, 20));
  expect([...signals.values()].map((signal) => signal.aborted)).toEqual([false, false]);
  leave();
  await vi.waitFor(() => expect(last.status()).toBe("ready"));
  expect(signals.get("/s1")!.aborted).toBe(true);
  expect(signals.has("/s3")).toBe(false);
});
