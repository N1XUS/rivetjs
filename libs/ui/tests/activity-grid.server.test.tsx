// Server suite: `ActivityGrid` prints every day with its level and name.
import { test } from "vitest";
import assert from "node:assert/strict";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { ActivityGrid } from "../src/components/activity-grid/index.ts";

const cells = (html: string) =>
  [...html.matchAll(/<span[^>]*role="gridcell"[^>]*>/g)].map(([tag]) => ({
    date: /data-date="([^"]*)"/.exec(tag)![1]!,
    level: Number(/data-level="(\d)"/.exec(tag)![1]),
    label: /aria-label="([^"]*)"/.exec(tag)![1]!,
  }));

test("activity grid SSR: a year by default, one tab stop on the last day", async () => {
  const html = await renderToString(() => <ActivityGrid data={[{ date: "2026-12-23", count: 3 }]} aria-label="Commits" />);
  const days = cells(html);
  assert.equal(days.length, 365);
  assert.equal(days.map((day) => day.date).sort()[0], "2025-12-24");
  assert.match(html, /role="grid"[^>]*aria-label="Commits"/);
  assert.equal(html.match(/role="row"/g)!.length, 7);
  assert.equal(html.match(/tabindex="0"/gi)!.length, 1);
  assert.match(html, /aria-label="Dec 23, 2026: 3"[^>]*tabindex="0"/i);
  assert.match(html, /--activity-grid-weeks:\s*53/);
});

test("activity grid SSR: levels by quartile and by threshold, counts of one day add up", async () => {
  const data = [1, 2, 3, 4, 5, 6, 7, 8].map((count, i) => ({ date: `2026-03-0${i + 1}`, count }));
  const level = async (ui: () => unknown) =>
    cells(await renderToString(ui as never))
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .map((day) => day.level);
  assert.deepEqual(await level(() => <ActivityGrid data={data} from="2026-03-01" to="2026-03-09" />), [1, 1, 2, 2, 3, 3, 4, 4, 0]);
  assert.deepEqual(await level(() => <ActivityGrid data={data} from="2026-03-01" thresholds={[2, 5, 8]} />), [1, 2, 2, 2, 3, 3, 3, 4]);
  const twice = [
    { date: "2026-03-01", count: 2 },
    { date: "2026-03-01", count: 3 },
  ];
  assert.equal(cells(await renderToString(() => <ActivityGrid data={twice} from="2026-03-01" />))[0]!.label, "Mar 1, 2026: 5");
});

test("activity grid SSR: the week starts where the locale says, months are named", async () => {
  // 1 March 2026 is a Sunday.
  const first = async (locale: string) =>
    cells(await renderToString(() => <ActivityGrid data={[]} from="2026-03-01" to="2026-03-14" locale={locale} />))[0]!.date;
  assert.equal(await first("en-US"), "2026-03-01");
  assert.equal(await first("de-DE"), "2026-03-02");
  const html = await renderToString(() => (
    <ActivityGrid data={[]} from="2026-01-01" to="2026-03-31" locale="de-DE" dayLabel={(count, date) => `${count} am ${date}`} />
  ));
  assert.deepEqual(
    [...html.matchAll(/activity-grid__month"[^>]*>(.*?)<\/span>/g)].map((match) => match[1]!.replace(/<!--.*?-->/g, "")),
    ["Jan", "Feb", "Mär"],
  );
  assert.match(html, /aria-label="0 am 01\.01\.2026"/);
});

test("activity grid SSR: legend; no data draws no squares", async () => {
  const html = await renderToString(() => (
    <ActivityGrid data={[]}>
      <ActivityGrid.Legend less="Weniger" more="Mehr">
        12 commits
      </ActivityGrid.Legend>
    </ActivityGrid>
  ));
  assert.equal(cells(html).length, 0);
  assert.match(html, /12 commits/);
  assert.match(html, /Weniger/);
});
