// A module of its own, so that a card nobody answers loads no announcer.
import { announce } from "../announcer/live-announcer.ts";

/** Speaks a message to screen readers, politely or at once. */
export const speak = (message: string, assertiveness: "polite" | "assertive"): void =>
  announce(message, assertiveness);
