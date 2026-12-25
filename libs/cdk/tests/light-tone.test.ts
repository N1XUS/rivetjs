// `@rivetjs/cdk/light-tone`: white tones on an even scale, colors as they are seen, one kind of light from another.
import { describe, expect, it } from "vitest";
import {
  LIGHT_PRESETS,
  colorAlong,
  hueOf,
  isSameLight,
  isSameTone,
  kelvinAt,
  kelvinRgb,
  kelvinShare,
  lightColor,
  rgbOf,
  toneAs,
  toneCss,
  toneRgb,
  type LightTone,
} from "../light-tone/index.tsx";

describe("white tones", () => {
  it("stand in even steps of 1 / K, there and back", () => {
    expect(kelvinShare(2200)).toBe(0);
    expect(kelvinShare(6500)).toBe(1);
    expect(kelvinShare(2700)).toBeCloseTo(0.28, 2);
    expect(kelvinShare(4000)).toBeCloseTo(0.68, 2);
    for (const kelvin of [2200, 2350, 3000, 5100, 6500]) expect(kelvinAt(kelvinShare(kelvin))).toBeCloseTo(kelvin, 6);
    expect(kelvinAt(0.5, [2700, 5000])).toBeCloseTo(3506.5, 1);
    expect(kelvinShare(9999)).toBe(1);
  });

  it("go from orange to blue without a jump", () => {
    expect(kelvinRgb(2700)).toEqual([255, 190, 118]);
    expect(kelvinRgb(2200)).toEqual([255, 158, 74]);
    expect(kelvinRgb(100)).toEqual([255, 141, 50]);
    let last = kelvinRgb(1800);
    for (let kelvin = 1810; kelvin <= 9000; kelvin += 10) {
      const next = kelvinRgb(kelvin);
      expect(Math.max(...next.map((part, i) => Math.abs(part - last[i]!)))).toBeLessThan(2);
      last = next;
    }
  });
});

describe("colors", () => {
  it("reads the forms a color comes in", () => {
    expect(rgbOf("#f80")).toEqual([255, 136, 0]);
    expect(rgbOf("#ff8800cc")).toEqual([255, 136, 0]);
    expect(rgbOf("rgb(255, 136, 0)")).toEqual([255, 136, 0]);
    expect(rgbOf("hsb(120, 100%, 100%)")).toEqual([0, 255, 0]);
    expect(rgbOf("hsl(240, 100%, 50%)")).toEqual([0, 0, 255]);
    expect(rgbOf("hsl(0, 0%, 50%)").map(Math.round)).toEqual([128, 128, 128]);
  });

  it("keeps the hue of a color that has none to be seen", () => {
    expect(hueOf("hsb(200, 0%, 100%)")).toEqual([200, 0]);
    expect(hueOf("#ffffff")).toEqual([0, 0]);
    expect(hueOf(lightColor(-30, 2))).toEqual([330, 1]);
  });

  it("draws light softer than paint, at full brightness", () => {
    expect(toneRgb({ kind: "color", color: "#800000" })[0]!.map(Math.round)).toEqual([255, 48, 48]);
    expect(toneCss({ kind: "white", kelvin: 2700 })).toBe("#ffbe76");
    expect(toneCss({ kind: "gradient", colors: ["#fff", "#fff", "#fff"] })).toBe("linear-gradient(to right, #ffffff, #ffffff, #ffffff)");
  });

  it("finds the color between", () => {
    expect(
      colorAlong(
        [
          [0, 0, 0],
          [100, 100, 100],
          [200, 0, 0],
        ],
        0.25,
      ),
    ).toEqual([50, 50, 50]);
    expect(
      colorAlong(
        [
          [0, 0, 0],
          [100, 100, 100],
          [200, 0, 0],
        ],
        1,
      ),
    ).toEqual([200, 0, 0]);
    expect(colorAlong([[7, 7, 7]], 0.4)).toEqual([7, 7, 7]);
  });
});

describe("toneAs", () => {
  const amber: LightTone = { kind: "color", color: lightColor(36, 0.85) };
  it("starts from the light that is on", () => {
    expect(toneAs("color", amber)).toBe(amber);
    expect(toneAs("white", amber)).toEqual({ kind: "white", kelvin: 2700 });
    expect(toneAs("white", { kind: "color", color: lightColor(210, 0.5) })).toEqual({ kind: "white", kelvin: 6500 });
    expect(toneAs("white", amber, [3000, 5000])).toEqual({ kind: "white", kelvin: 3000 });
    const warm = toneAs("color", { kind: "white", kelvin: 2700 });
    expect(warm.kind === "color" && hueOf(warm.color)).toEqual([32, 0.7]);
  });

  it("puts two neighbors beside a color, never over the end of the scale", () => {
    for (let hue = 0; hue < 360; hue += 15) {
      const tone = toneAs("gradient", { kind: "color", color: lightColor(hue, 0.6) });
      const places = tone.kind === "gradient" ? tone.colors.map((color) => (hueOf(color)[0] - 90 + 360) % 360) : [];
      expect(places[0]).toBeLessThan(places[1]!);
      expect(places[1]).toBeLessThan(places[2]!);
    }
    const back = toneAs("color", { kind: "gradient", colors: ["#f00", lightColor(200, 0.4), "#00f"] });
    expect(back.kind === "color" && hueOf(back.color)).toEqual([200, 0.4]);
  });
});

describe("isSameLight", () => {
  const warm: LightTone = { kind: "white", kelvin: 2700 };
  it("forgives what a lamp rounds", () => {
    expect(isSameLight({ tone: warm, brightness: 0.6 }, { tone: { kind: "white", kelvin: 2703 }, brightness: 0.598 })).toBe(true);
    expect(isSameLight({ tone: warm, brightness: 0.6 }, { tone: warm, brightness: 0.5 })).toBe(false);
    expect(isSameLight({ tone: warm }, { tone: { kind: "white", kelvin: 4000 } })).toBe(false);
    expect(isSameLight({ tone: warm, brightness: 0 }, { tone: { kind: "color", color: "#f00" }, brightness: 0 })).toBe(true);
  });

  it("knows its presets apart", () => {
    for (const a of LIGHT_PRESETS) expect(LIGHT_PRESETS.filter((b) => isSameTone(a.tone, b.tone))).toEqual([a]);
  });
});
