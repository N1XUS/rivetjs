// The words of a search that is cleared leave: the on-demand side of `@rivetjs/cdk/search-field/motion`. It is asked for when the field is
// touched for the first time; a search cleared before that is empty at once.
import type { SearchFieldMotion } from "@rivetjs/cdk/search-field/motion";

let move: SearchFieldMotion | undefined;
let asked: Promise<void> | undefined;

export const askSearchMotion = (): void => {
  asked ??= import("@rivetjs/cdk/search-field/motion").then((module) => void (move = module.moveClearedSearch));
};

/** `motion` of the cdk `SearchField`. */
export const moveSearch: SearchFieldMotion = (input) => (move ? move(input) : askSearchMotion());
