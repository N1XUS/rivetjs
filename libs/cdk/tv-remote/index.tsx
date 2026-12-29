// `@rivetjs/cdk/tv-remote`: the parts of a remote for a television. A pad that takes swipes with their speed, a bar for the volume, and
// rows of pictures whose focus follows the pad. Behaviour only; `@rivetjs/ui/tv-remote` adds the look.
export { attachTvPad, type TvDirection, type TvPadController, type TvPadOptions } from "./pad.ts";
export { attachTvShelves, type TvPlace, type TvShelvesController, type TvShelvesOptions } from "./shelves.ts";
export { attachTvVolume, tvLevelPlace, type TvVolumeController, type TvVolumeOptions } from "./volume.ts";
