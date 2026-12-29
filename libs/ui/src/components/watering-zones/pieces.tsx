import type { Content } from "@rivetjs/runtime/jsx-runtime";

import { percent } from "./first-picture.ts";
import type { FirstPicture } from "./first-picture.ts";

/** The times at which a zone gets water, as they are drawn first. Without a zone: the rests of the pump. */
export const piecesOf = ({ pieces, span }: FirstPicture, zone: string | undefined): Content =>
  pieces
    .filter((piece) => piece.zone === zone)
    .map(({ from, to }) => (
      <rect height="100%" width={percent((to - from) / span)} x={percent(from / span)} y="0" />
    ));
