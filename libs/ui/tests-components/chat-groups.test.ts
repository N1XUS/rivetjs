// `ChatConversation.Content isGrouped` (`/chat-groups`): gaps, corners, one picture and one line for each group, room for a reaction. All of it
// is CSS, so the page runs nothing. The second thread has another size, radius and direction: the same rules hold.
import { test, afterAll, beforeAll } from "vitest";
import assert from "node:assert/strict";
import { stories, type Stories } from "./harness.ts";

let s: Stories;
beforeAll(async () => (s = await stories()));
afterAll(async () => s?.close());

test("chat groups: gaps, corners, one picture, one line", async () => {
  const page = await s.browser.newPage({ viewport: { width: 1000, height: 1000 } });
  await page.goto(s.origin + "/chat-groups");
  await page.waitForLoadState("networkidle");
  assert.equal(await page.evaluate(() => document.querySelector("[data-boot]") === null), true);
  for (const [id, radius] of [
    ["plain", 24],
    ["custom", 12],
  ] as const) {
    const seen = await page.evaluate((id) => {
      const root = document.getElementById(id)!;
      const of = (name: string) => root.querySelector(`.${name}`)!;
      const bubble = (name: string) => of(name).querySelector(".chat-message__bubble")!;
      const gap = (a: string, b: string) => Math.round(bubble(b).getBoundingClientRect().top - bubble(a).getBoundingClientRect().bottom);
      const corners = (name: string) => {
        const c = getComputedStyle(bubble(name));
        return [c.borderStartStartRadius, c.borderStartEndRadius, c.borderEndEndRadius, c.borderEndStartRadius].map((each) => parseFloat(each));
      };
      const picture = (name: string) => getComputedStyle(of(name).querySelector(".chat-message__avatar")!).opacity;
      const badge = of("u2").querySelector("[data-reaction-badge]")!.getBoundingClientRect();
      const avatar = of("a2").querySelector("[data-slot=avatar]")!.getBoundingClientRect();
      return {
        gaps: [gap("a1", "a2"), gap("a2", "b1"), gap("b1", "u1"), gap("u1", "u2"), gap("u2", "u3")],
        corners: Object.fromEntries(["a1", "a2", "b1", "u1", "u2", "u3", "u4"].map((name) => [name, corners(name)])),
        pictures: [picture("a1"), picture("a2"), picture("b1")],
        lines: ["u1", "u3"].map((name) => (of(name).querySelector(".chat-message__meta") as HTMLElement).offsetHeight > 0),
        badgeRoom: bubble("u3").getBoundingClientRect().top - badge.bottom,
        avatarBottom: Math.abs(avatar.bottom - bubble("a2").getBoundingClientRect().bottom),
        short: bubble("a1").getBoundingClientRect().width / bubble("a2").getBoundingClientRect().width,
        fits: document.documentElement.scrollWidth <= innerWidth,
      };
    }, id);
    const joint = radius * 0.28;
    const near = (a: number[], b: number[], what: string) =>
      a.forEach((value, i) => assert.ok(Math.abs(value - b[i]!) < 0.1, `${id} ${what}: ${a} is not ${b}`));
    assert.deepEqual(seen.gaps, [3, 16, 16, 3, 16], id);
    near(seen.corners.a1!, [radius, radius, radius, joint], "a1");
    near(seen.corners.a2!, [joint, radius, radius, radius], "a2");
    near(seen.corners.b1!, [radius, radius, radius, radius], "b1");
    near(seen.corners.u1!, [radius, radius, joint, radius], "u1");
    near(seen.corners.u2!, [radius, joint, joint, radius], "u2");
    near(seen.corners.u3!, [radius, joint, radius, radius], "u3");
    near(seen.corners.u4!, [radius, radius, radius, radius], "u4");
    assert.deepEqual(seen.pictures, ["0", "1", "1"], id);
    assert.deepEqual(seen.lines, [false, true], id);
    assert.ok(seen.short < 0.9, `${id}: a short bubble is as wide as a long one`);
    assert.ok(seen.fits, `${id}: the page scrolls sideways`);
    assert.ok(seen.badgeRoom >= 2, `${id}: reaction ${seen.badgeRoom} px above the next bubble`);
    assert.ok(seen.avatarBottom < 1, `${id}: picture ${seen.avatarBottom} px off the last bubble`);
  }
  await page.close();
});
