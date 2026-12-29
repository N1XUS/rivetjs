import { bedRows } from "@rivetjs/cdk/home-plan";
import type { Box, GardenPlant, GardenShape, Point } from "@rivetjs/cdk/home-plan";
import type { JSX } from "@rivetjs/runtime/jsx-runtime";

import type { GardenColor } from "./colors.ts";
import { roundRect, short } from "./pen.ts";
import type { HomeMapPen } from "./pen.ts";
import { standAt } from "./standing.ts";
import type { Standing } from "./standing.ts";

/** What every piece of the garden gets. */
interface GardenPieceProps {
  /** Finds the places in the picture. */
  pen: HomeMapPen;
  /** Writes a color for a light and a dark page. */
  color: GardenColor;
}

/** Everything in the garden that stands: trees, bushes, the rows of the beds and the well. */
export function standingGarden(garden: GardenShape, pieces: GardenPieceProps): Standing[] {
  const { trees = [], bushes = [], zones, well } = garden;
  const rows = zones.filter(({ kind }) => kind === "bed").flatMap((zone) => bedRows(zone));
  return [
    ...trees.map((tree) => standAt(...tree.at, () => <Tree {...pieces} plant={tree} />)),
    ...bushes.map(({ at, size }) =>
      standAt(...at, () => <Crown {...pieces} at={at} height={size * 0.8} size={size} />),
    ),
    ...rows.map(({ box, plants }) =>
      standAt((box[0] + box[2]) / 2, box[3], () => <Row {...pieces} box={box} plants={plants} />),
    ),
    ...(well ? [standAt(...well, () => <Well {...pieces} at={well} />)] : []),
  ];
}

/** Props of the ground of a garden. */
interface GardenGroundProps extends GardenPieceProps {
  /** The garden as the plan has it. */
  garden: GardenShape;
}

/** The ground with its side, the paving and all zones. */
export const GardenGround = ({ pen, color, garden }: GardenGroundProps): JSX.Element => (
  <>
    <rect style={color("edge")} transform={pen.flat(-9)} {...roundRect(garden.lot, 16)} />
    <rect style={color("edge")} transform={pen.flat(-4.5)} {...roundRect(garden.lot, 16)} />
    <g transform={pen.flat()}>
      <rect style={color("paving")} {...roundRect(garden.lot, 16)} />
      {garden.zones.map(({ box, kind }) => (
        <rect style={color(kind === "bed" ? "soil" : "grass")} {...roundRect(box, 10)} />
      ))}
    </g>
  </>
);

/** Props of the crown of a tree or a bush. */
interface CrownProps extends GardenPieceProps {
  /** Where it stands on the ground. */
  at: Point;
  /** How high its middle is, in units of the plan. */
  height: number;
  /** Half its width, in units of the plan. */
  size: number;
}

/** A crown: a circle, and a lighter one where the light falls. */
const Crown = ({ pen, color, at, height, size }: CrownProps): JSX.Element => {
  const [x, y] = pen.at(...at, height);
  return (
    <>
      <circle cx={x} cy={y} r={size} style={color("leaf")} />
      <circle
        cx={short(x - size * 0.13)}
        cy={short(y - size * 0.15)}
        r={short(size * 0.8)}
        style={color("leafLit")}
      />
    </>
  );
};

/** Props of a tree in the garden. */
interface TreeProps extends GardenPieceProps {
  /** The tree as the garden has it. */
  plant: GardenPlant;
}

/** A trunk with a crown on it. */
const Tree = ({ pen, color, plant: { at, size } }: TreeProps): JSX.Element => (
  <>
    <path
      data-line=""
      d={`M${pen.at(...at).join(" ")}L${pen.at(...at, size).join(" ")}`}
      stroke-width="4.5"
      style={color("trunk")}
    />
    <Crown pen={pen} color={color} at={at} height={size * 1.55} size={size} />
  </>
);

/** Props of one row of a bed. */
interface RowProps extends GardenPieceProps {
  /** The ground of the row. */
  box: Box;
  /** The place of every plant in it. */
  plants: readonly Point[];
}

/** A row of a bed with its plants. */
const Row = ({ pen, color, box, plants }: RowProps): JSX.Element => {
  const [first, second = first] = plants;
  const [x0, y0] = pen.at(...first!);
  const [x1, y1] = pen.at(...second!);
  const gap = Math.hypot(x1 - x0, y1 - y0) || 1;
  return (
    <>
      <rect style={color("rowSide")} transform={pen.flat()} {...roundRect(box, 5)} />
      <rect style={color("row")} transform={pen.flat(4)} {...roundRect(box, 5)} />
      {/* Round ends of dashes without a length: plants. */}
      <path
        data-line=""
        d={`M${pen.at(...first!, 6).join(" ")}L${pen.at(...plants.at(-1)!, 6).join(" ")}`}
        stroke-dasharray={`0.01 ${short(gap)}`}
        stroke-linecap="round"
        stroke-width="11"
        style={color("leaf")}
      />
    </>
  );
};

/** Props of the well in the garden. */
interface WellProps extends GardenPieceProps {
  /** The middle of the well on the ground. */
  at: Point;
}

/** A ring of stone with water in it. */
const Well = ({ pen, color, at }: WellProps): JSX.Element => {
  const [x, y] = at;
  return (
    <>
      {[0, 4.5].map((z) => (
        <circle cx={x} cy={y} r="22" style={color("stone")} transform={pen.flat(z)} />
      ))}
      <circle cx={x} cy={y} r="22" style={color("stoneTop")} transform={pen.flat(9)} />
      <circle cx={x} cy={y} opacity="0.62" r="15" style={color("water")} transform={pen.flat(9)} />
    </>
  );
};
