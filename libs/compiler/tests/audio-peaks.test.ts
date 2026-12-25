import { afterAll, beforeAll, test } from "vitest";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { build, createServer } from "vite";
import { peaksOf as inBrowser } from "@rivetjs/cdk/voice";
import { parsePeaksId, peaksModule, peaksOf, readWav } from "../audio/peaks.ts";
import { rivet } from "../vite.ts";

let root = "";
beforeAll(async () => {
  await mkdir(".artifacts", { recursive: true });
  root = await mkdtemp(resolve(".artifacts/audio-peaks-"));
});
afterAll(() => rm(root, { recursive: true, force: true }));

/** Two seconds at 8 kHz: the first half quiet, the second loud. */
const sample = (i: number) => (i < 8000 ? 0.2 : 0.8) * (i % 2 ? 1 : -1);
function wav(bits: 8 | 16 | 24 | 32 | 64, { float = false, channels = 1, extensible = false, extra = false, cut = 0 } = {}): Buffer {
  const bytes = bits / 8;
  const body = Buffer.alloc(16000 * channels * bytes);
  for (let i = 0; i < 16000; i++)
    for (let c = 0; c < channels; c++) {
      const at = (i * channels + c) * bytes;
      if (float) bits === 32 ? body.writeFloatLE(sample(i), at) : body.writeDoubleLE(sample(i), at);
      else if (bits === 8) body[at] = Math.round(sample(i) * 127) + 128;
      else body.writeIntLE(Math.round(sample(i) * (2 ** (bits - 1) - 1)), at, bytes);
    }
  const chunk = (name: string, data: Buffer) => {
    const head = Buffer.alloc(8);
    head.write(name, "latin1");
    head.writeUInt32LE(data.length, 4);
    return Buffer.concat([head, data, Buffer.alloc(data.length % 2)]);
  };
  const fmt = Buffer.alloc(extensible ? 40 : 16);
  fmt.writeUInt16LE(extensible ? 0xfffe : float ? 3 : 1, 0);
  fmt.writeUInt16LE(channels, 2);
  fmt.writeUInt32LE(8000, 4);
  fmt.writeUInt32LE(8000 * channels * bytes, 8);
  fmt.writeUInt16LE(channels * bytes, 12);
  fmt.writeUInt16LE(bits, 14);
  if (extensible) fmt.writeUInt16LE(float ? 3 : 1, 24);
  const rest = Buffer.concat([Buffer.from("WAVE"), chunk("fmt ", fmt), ...(extra ? [chunk("LIST", Buffer.from("odd"))] : []), chunk("data", body)]);
  const file = Buffer.concat([Buffer.from("RIFF\0\0\0\0", "latin1"), rest]);
  return cut ? file.subarray(0, file.length - cut) : file;
}

test("every kind of WAV gives the same bars", () => {
  const files = {
    pcm8: wav(8),
    pcm16: wav(16),
    pcm24: wav(24),
    pcm32: wav(32),
    float32: wav(32, { float: true }),
    float64: wav(64, { float: true }),
    stereo: wav(16, { channels: 2 }),
    extensible: wav(24, { extensible: true }),
    "a chunk of odd length first": wav(16, { extra: true }),
  };
  for (const [name, file] of Object.entries(files)) {
    const { channels, rate } = readWav(file);
    assert.equal(rate, 8000, name);
    assert.equal(channels[0]!.length, 16000, name);
    assert.deepEqual(peaksOf(channels, 4), [0.25, 0.25, 1, 1], name);
  }
});

test("a recording that was cut off is read as far as it goes", () => {
  assert.equal(readWav(wav(16, { cut: 16000 })).channels[0]!.length, 8000);
});

test("the build and the browser give the same bars", () => {
  const sound = Float32Array.from({ length: 24_000 }, (_, i) => Math.sin(i / 7) * Math.abs(Math.sin(i / 3000)));
  const ours = peaksOf([sound], 48);
  inBrowser([sound], 48).forEach((value, i) => assert.ok(Math.abs(value - ours[i]!) <= 0.006, `${i}: ${value} ${ours[i]}`));
  assert.deepEqual(peaksOf([new Float32Array(100)], 3), [0, 0, 0]);
});

test("ids: only ?peaks, with a check of the file and of `parts`", () => {
  assert.equal(parsePeaksId("/a/note.mp3"), null);
  assert.equal(parsePeaksId("/a/note.mp3?url"), null);
  assert.deepEqual(parsePeaksId("/a/note.mp3?peaks"), { file: "/a/note.mp3", parts: 96 });
  assert.deepEqual(parsePeaksId("/a/note.wav?parts=48&peaks"), { file: "/a/note.wav", parts: 48 });
  assert.throws(() => parsePeaksId("/a/note.m4a?peaks"), /reads \.mp3 and \.wav files/);
  assert.throws(() => parsePeaksId("/a/note.mp3?parts=0&peaks"), /whole number from 1 to 2000/);
});

test("a file that is no recording fails with its name", async () => {
  const file = resolve(root, "text.wav");
  await writeFile(file, "hello");
  await assert.rejects(peaksModule({ file, parts: 4 }), /text\.wav: not a WAV file/);
});

test("vite build: the numbers are in the bundle, the recording is not, and an unused import costs nothing", async () => {
  await writeFile(resolve(root, "note.wav"), wav(16));
  await writeFile(resolve(root, "used.ts"), 'import peaks, { duration } from "./note.wav?parts=4&peaks"; globalThis.result = { peaks, duration };');
  await writeFile(resolve(root, "unused.ts"), 'import peaks from "./note.wav?parts=4&peaks"; globalThis.result = 1;');
  const bundle = async (entry: string) => {
    const outDir = resolve(root, "out-" + entry);
    await build({
      root,
      configFile: false,
      logLevel: "silent",
      plugins: [rivet()],
      build: { outDir, emptyOutDir: true, lib: { entry: resolve(root, entry + ".ts"), formats: ["es"], fileName: "out" } },
    });
    const files = (await readdir(outDir, { recursive: true })).filter((file) => file.includes("."));
    assert.equal(files.length, 1, files.join());
    return readFile(resolve(outDir, files[0]!), "utf8");
  };
  const used = await bundle("used");
  assert.match(used, /\[\s*0?\.25,\s*0?\.25,\s*1,\s*1\s*\]/);
  assert.match(used, /duration: 2|= 2\b/);
  assert.doesNotMatch(await bundle("unused"), /freeze|\.25/);
});

test("vite dev: serves the numbers and reads the file again after it changed", async () => {
  const file = resolve(root, "dev.wav");
  await writeFile(file, wav(16));
  const server = await createServer({ root, configFile: false, logLevel: "silent", plugins: [rivet()], server: { middlewareMode: true, ws: false } });
  try {
    const load = async () => (await server.ssrLoadModule("/dev.wav?parts=2&peaks")) as { default: number[]; duration: number };
    const first = await load();
    assert.deepEqual([...first.default], [0.25, 1]);
    assert.equal(first.duration, 2);
    await writeFile(file, wav(16, { cut: 16000 }));
    for (const mod of server.moduleGraph.getModulesByFile(file) ?? []) server.moduleGraph.invalidateModule(mod);
    assert.equal((await load()).duration, 1);
  } finally {
    await server.close();
  }
});
