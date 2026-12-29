import type { StyleProp } from "./part-props.ts";

/** The style of the app, below what a part needs itself. A string cannot be merged and is left out. */
export const styleOf = (style: unknown): StyleProp => (typeof style === "object" && style ? (style as StyleProp) : {});
