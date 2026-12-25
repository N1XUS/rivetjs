// Canvas effects for any element. See CLAUDE.md. Nothing runs at import time or on the server;
// call from a client effect or a handler, and stop from its cleanup.
export { drawEffect, stopEffect } from "./cells.ts";
export type { EffectField, EffectFrame, EffectLook, EffectLookFunction, EffectMotion, EffectOptions, EffectStatus, FieldProgram } from "./cells.ts";
export { auroraField, beamField, dotsField, lineField } from "./fields.ts";
export { orbField } from "./orb.ts";
export type { OrbFigure, OrbPose, OrbState, OrbStrand } from "./orb.ts";
export type { EffectPalette, EffectPalettes } from "./palette.ts";
export * from "./veil.ts";
export * from "./spotlight.ts";
export * from "./wave.ts";
export * from "./generating.ts";
