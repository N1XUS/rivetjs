import type { Content, JSX } from "@rivetjs/runtime/jsx-runtime";

import { SensorTileAction } from "./action.tsx";
import { SensorTileHours } from "./hours.tsx";
import { SensorTilePlot } from "./plot.tsx";
import { SensorTileName, SensorTileNote, SensorTileValue } from "./text.tsx";
import { SensorTileWater } from "./water.tsx";

/** What the tile of an app has beside our pieces. */
interface PiecesProps {
  /** Stands over the words and under the button. */
  children?: Content;
}

/** All of the tile. Pieces stand absolutely, so their order only says what lies over what. */
export const Pieces = (props: PiecesProps): JSX.Element => (
  <>
    <SensorTilePlot />
    <SensorTileHours />
    <SensorTileWater />
    <SensorTileName />
    <SensorTileValue />
    <SensorTileNote />
    {props.children}
    <SensorTileAction />
  </>
);
