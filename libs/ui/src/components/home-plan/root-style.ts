import { homeView, houseView, houseWhole } from "@rivetjs/cdk/home-plan";
import type { HomePlanColors } from "@rivetjs/cdk/home-plan";

import type { StyleProp } from "../../utils/part-props.ts";
import { known } from "./picture/colors.ts";
import type { Where } from "./where.ts";

/** The part of the plan that the page shows at first, for the places of all parts. */
export function viewStyle({ house, isWhole, plan, room }: Where): StyleProp {
  const all = house();
  const inHouse = all && (isWhole() ? houseWhole(all) : houseView(all, room()));
  const { x, y, width, height } = inHouse ?? homeView(plan(), room());
  return { "--x": x, "--y": y, "--width": width, "--height": height };
}

/** The colors of the app as CSS variables, which the stylesheet and the canvas read. */
export const colorStyle = (colors: HomePlanColors | undefined): StyleProp =>
  Object.fromEntries(
    Object.entries(colors ?? {}).flatMap(([name, color]) => (color ? [[`--home-plan-${name}`, color]] : [])),
  );

/** Whether a color of the app is dark, so that words on it can be read. Nothing for a color only a browser knows. */
export function toneOf(given: string | undefined): "dark" | "light" | undefined {
  const color = known(given);
  if (!color) return undefined;
  const brightness = (color[0]! * 0.3 + color[1]! * 0.59 + color[2]! * 0.11) / 255;
  return brightness < 0.45 ? "dark" : "light";
}
