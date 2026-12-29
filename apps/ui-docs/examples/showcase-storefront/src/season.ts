/** Quarter of the year that picks the picture and the words of the promo card. */
export type Season = "winter" | "spring" | "summer" | "autumn";

/** Half of the world the shop sells in: the south has summer in December. */
export type Hemisphere = "north" | "south";

const SEASONS: Season[] = ["winter", "spring", "summer", "autumn"];

/** Tells the season of a day by whole months: winter starts on December 1 in the north, on June 1 in the south. */
export function seasonOf(day: Date, hemisphere: Hemisphere = "north"): Season {
  const monthsFromDecember = (day.getUTCMonth() + 1) % 12;
  const quarter = Math.floor(monthsFromDecember / 3);

  return SEASONS[hemisphere === "north" ? quarter : (quarter + 2) % 4];
}
