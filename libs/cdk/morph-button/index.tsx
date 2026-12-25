// `@rivetjs/cdk/morph-button`: a button that becomes its own progress, then a tick, then a card. One solid shape the whole time.
// Behaviour only; `@rivetjs/ui/morph-button` adds the look. The line that is a loader and then a check works on its own too.
export { attachMorphButton, type MorphButtonController, type MorphButtonOptions, type MorphButtonStatus } from "./attach.ts";
export { attachLoaderLine, LOADER_CHECK, LOADER_REST, LOADER_TRACK, type LoaderLine } from "./loader.ts";
