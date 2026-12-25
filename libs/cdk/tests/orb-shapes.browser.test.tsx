// SVG as a shape of the orb, in Chromium: which lines are read, where they are, and that nothing of the text gets into the page.
import { expect, it } from "vitest";
import { svgStrokes } from "../effects/orb-shapes/svg.ts";
import type { OrbStroke } from "../effects/orb-shapes/outline.ts";

const box = ({ points }: OrbStroke) => {
  const [xs, ys] = [points.map((point) => point[0]), points.map((point) => point[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((value) => Math.round(value));
};

it("reads every basic element", () => {
  const strokes = svgStrokes(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
    <circle cx="50" cy="50" r="40"/><ellipse cx="50" cy="50" rx="20" ry="10"/><rect x="10" y="20" width="30" height="40" rx="4"/>
    <line x1="0" y1="0" x2="10" y2="20" stroke="red"/><polyline points="0,0 10,0 10,10"/><polygon points="0,0 20,0 20,20"/>
  </svg>`);
  expect(strokes.map(box)).toEqual([
    [10, 10, 90, 90],
    [30, 40, 70, 60],
    [10, 20, 40, 60],
    [0, 0, 10, 20],
    [0, 0, 10, 10],
    [0, 0, 20, 20],
  ]);
  expect(strokes.map((stroke) => stroke.isClosed)).toEqual([true, true, true, false, false, true]);
});

it("splits a path into its lines; a relative one starts where the last one ended", () => {
  const strokes = svgStrokes("M10 10h20v20h-20z m5 5h4 m2 0 6 6");
  expect(strokes.map(box)).toEqual([
    [10, 10, 30, 30],
    [15, 15, 19, 15],
    [21, 15, 27, 21],
  ]);
});

it("follows nested transforms and references", () => {
  const strokes = svgStrokes(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">
    <defs><path id="eye" d="M0 0h2v2h-2z"/></defs>
    <g transform="translate(10 0)"><g transform="scale(2)"><path d="M1 1h4v4h-4z"/></g><use href="#eye" x="5" y="7"/><use xlink:href="#eye"/></g>
  </svg>`);
  expect(strokes.map(box)).toEqual([
    [12, 2, 20, 10],
    [15, 7, 17, 9],
    [10, 0, 12, 2],
  ]);
});

it("skips what is not seen", () => {
  const strokes = svgStrokes(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
    <path d="M0 0h24v24H0z" fill="none"/><clipPath id="a"><rect width="9" height="9"/></clipPath><mask id="b"><rect width="9" height="9"/></mask>
    <g display="none"><circle r="4"/></g><circle r="5" style="visibility:hidden"/><g fill="none"><circle r="6"/><circle r="7" stroke="currentColor"/></g>
  </svg>`);
  expect(strokes.map(box)).toEqual([[-7, -7, 7, 7]]);
});

it("reads elements without an svg around them, and gives nothing for nonsense", () => {
  expect(svgStrokes('<path d="M2 2h4"/><circle cx="9" cy="9" r="2"/>')).toHaveLength(2);
  for (const text of ["", "hello", "<svg", "<p>text</p>", "M", '<svg xmlns="http://www.w3.org/2000/svg"><use href="#a"/><g id="a"><use href="#a"/></g></svg>'])
    expect(svgStrokes(text)).toEqual([]);
});

it("runs nothing, loads nothing and leaves nothing in the page", async () => {
  const before = document.body.innerHTML;
  const strokes = svgStrokes(`<svg onload="window.__ran = 1"><script>window.__ran = 2</script><image href="/x.png" onerror="window.__ran = 3"/>
    <foreignObject><img src="x" onerror="window.__ran = 4"></foreignObject><circle r="3" onclick="1"/><path d="M0 0h1" onload="window.__ran = 5"/></svg>`);
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(strokes).toHaveLength(2);
  expect("__ran" in window).toBe(false);
  expect(document.body.innerHTML).toBe(before);
});
