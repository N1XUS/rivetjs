// `Avatar.Fallback name`: initials, colours that belong to the name, limits of the palette.
import assert from "node:assert/strict";
import { test } from "vitest";
import { renderToString } from "@rivetjs/runtime/testing/server";
import { AVATAR_PALETTE, Avatar, nameColors, type AvatarPalette } from "../src/components/avatar/index.ts";

/** Thousand names in three scripts. */
const NAMES = ["Ana Reed", "Мія Коваль", "美咲", "Leo"].flatMap((name) => Array.from({ length: 250 }, (_, i) => `${name} ${i}`));

/** Distance in degrees from a hue to the nearest allowed arc, 0 inside. */
const distanceTo = (hue: number, arcs: AvatarPalette["hues"]): number =>
  Math.min(...arcs.flatMap(([from, to]) => [-360, 0, 360].map((turn) => Math.max(from - hue - turn, hue + turn - to, 0))));

test("a name gives initials and colours, the same ones each time", async () => {
  const draw = () =>
    renderToString(() => (
      <Avatar>
        <Avatar.Fallback name="Ines Maria Halloran" />
      </Avatar>
    ));
  const html = await draw();
  assert.match(html, />IH</);
  assert.match(html, /avatar__fallback--named/);
  const { hue, deepHue, tilt } = nameColors("Ines Maria Halloran");
  assert.ok(html.includes(`--avatar-hue:${hue};--avatar-deep-hue:${deepHue};--avatar-tilt:${tilt}`), html);
  assert.deepEqual(nameColors("  ines maria halloran "), { hue, deepHue, tilt }, "case and outer spaces do not matter");
  assert.equal(await draw(), html);
});

test("own children and own style win over the name", async () => {
  const html = await renderToString(() => (
    <Avatar>
      <Avatar.Fallback name="Ines Halloran" style={{ "--avatar-hue": 200 }}>
        <b>7</b>
      </Avatar.Fallback>
    </Avatar>
  ));
  assert.match(html, /<b>7<\/b>/);
  assert.doesNotMatch(html, /IH/);
  assert.match(html, /--avatar-hue:200/);
});

test("without a name nothing changes", async () => {
  const html = await renderToString(() => (
    <Avatar>
      <Avatar.Fallback>AB</Avatar.Fallback>
    </Avatar>
  ));
  assert.doesNotMatch(html, /--avatar-|--named|style=/);
});

test("one word, letters of two units and an empty name", async () => {
  const initials = async (name: string) =>
    (
      await renderToString(() => (
        <Avatar>
          <Avatar.Fallback name={name} />
        </Avatar>
      ))
    ).replace(/<!--.*?-->|<[^>]*>/g, "");
  assert.equal(await initials("Leo"), "L");
  assert.equal(await initials("𝒜da 𝒵oe"), "𝒜𝒵");
  assert.equal(await initials(""), "");
});

test("both hues stay inside the limits, also when they are very narrow", () => {
  const limits: Partial<AvatarPalette>[] = [{}, { hues: [[200, 310]] }, { hues: [[-40, 62]] }, { hues: [[240, 260]] }, { hues: [[350, 380]] }];
  for (const limit of limits) {
    const { hues } = { ...AVATAR_PALETTE, ...limit };
    for (const name of NAMES) {
      const { hue, deepHue, tilt } = nameColors(name, limit);
      assert.ok(distanceTo(hue, hues) <= 0.5 && distanceTo(deepHue, hues) <= 0.5, `${name}: ${hue}, ${deepHue}`);
      assert.ok(Math.abs(tilt) <= AVATAR_PALETTE.tilt);
    }
  }
});

test("names spread over the whole palette", () => {
  const colors = NAMES.map((name) => nameColors(name));
  assert.ok(new Set(colors.map((color) => JSON.stringify(color))).size > NAMES.length * 0.97, "hardly two names with the same result");
  const perArc = Array.from({ length: 9 }, () => 0);
  const share = (hue: number) => (hue <= 62 ? hue : hue - 86) / 274;
  for (const { hue } of colors) perArc[Math.min(8, Math.floor(share(hue) * 9))]!++;
  assert.ok(Math.min(...perArc) > NAMES.length / 9 / 2, perArc.join(" "));
});
