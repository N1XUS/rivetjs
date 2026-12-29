// SSR: a Transcript that begins in the middle marks its words in the first picture, whoever wrote them.
import { expect, test } from "vitest";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { Transcript } from "../src/components/transcript/index.ts";

const WORDS = [
  { text: "Hi", start: 0, end: 0.4, speaker: "Mia" },
  { text: "there.", start: 0.5, end: 1, speaker: "Mia" },
];
const marks = (html: string, name: string) => [...html.matchAll(new RegExp(`<span[^>]* ${name}[^>]*>([^<]*)`, "g"))].map((match) => match[1]);

test("words as data", async () => {
  const html = await renderToString(() => <Transcript words={WORDS} currentTime={0.7} />);
  expect(marks(html, "data-spoken")).toEqual(["Hi", "there."]);
  expect(marks(html, "data-active")).toEqual(["there."]);
  expect(html.replace(/<[^>]*>/g, "")).toContain("Hi there. ");
});

test("words written by hand: `end` says which one is spoken now", async () => {
  const html = await renderToString(() => (
    <Transcript currentTime={0.7}>
      <Transcript.Turn speaker={<b>Mia</b>}>
        <Transcript.Word start={0} end={0.4}>
          Hi
        </Transcript.Word>
        <Transcript.Word start={0.5} end={1}>
          there.
        </Transcript.Word>
      </Transcript.Turn>
    </Transcript>
  ));
  expect(marks(html, "data-spoken")).toEqual(["Hi", "there."]);
  expect(marks(html, "data-active")).toEqual(["there."]);
});
