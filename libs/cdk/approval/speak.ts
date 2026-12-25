// Lazy entry of the live announcer: the approval flow imports it with its first message, so a card nobody answers loads none of it.
import { announce } from "../announcer/live-announcer.ts";

export const speak = (message: string, assertiveness: "polite" | "assertive"): void => announce(message, assertiveness);
