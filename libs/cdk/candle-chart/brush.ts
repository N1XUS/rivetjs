import type { CandleParts } from "./parts.ts";

const COLORS = ["ink", "muted", "line", "up", "down", "accent", "surface"] as const;

/** A straight line from the first point to the second. */
type Line = [x1: number, y1: number, x2: number, y2: number];

/** A few words in a round box. */
interface Tag {
  /** Middle of the box, from the left. */
  x: number;
  /** Middle of the box, from the top. */
  y: number;
  /** How wide the box is, in pixels. */
  width: number;
  /** Colour of the box behind the words. */
  fill: string;
  /** The words, in the colour of the surface. */
  text: string;
}

/** The canvas with the colours and the font of the page. */
export interface Brush {
  /** Where everything is drawn, in CSS pixels. */
  context: CanvasRenderingContext2D;
  /** Colours by name, from elements the stylesheet colours. */
  color: Record<(typeof COLORS)[number], string>;
  /** The font of the plot, as the canvas wants it. */
  font: string;
  /** Reads colours and font again: the theme may be another one. */
  readLook(): void;
  /** Draws words in a round box. */
  tag(tag: Tag): void;
  /** Draws dashed lines, all of one colour. */
  dashed(dash: number[], stroke: string, ...lines: Line[]): void;
}

/** Creates the brush. Call `readLook` before the first frame. */
export function createBrush({ canvas, find, plot }: CandleParts): Brush {
  const context = canvas.getContext("2d")!;
  /** Reads the colour the stylesheet gives an empty element. */
  const colorOf = (name: string): string => getComputedStyle(find(`color=${name}`)!).color;
  const brush: Brush = {
    context,
    color: {} as Brush["color"],
    font: "",
    readLook() {
      brush.color = Object.fromEntries(COLORS.map((name) => [name, colorOf(name)])) as Brush["color"];
      brush.font = `13px ${getComputedStyle(plot).fontFamily}`;
    },
    tag({ x, y, width, fill, text }) {
      context.fillStyle = fill;
      context.beginPath();
      context.roundRect(x - width / 2, y - 12, width, 24, 12);
      context.fill();
      context.fillStyle = brush.color.surface;
      context.textAlign = "center";
      context.fillText(text, x, y + 0.5);
    },
    dashed(dash, stroke, ...lines) {
      context.setLineDash(dash);
      context.strokeStyle = stroke;
      context.lineWidth = 1;
      context.beginPath();
      for (const [x1, y1, x2, y2] of lines) {
        context.moveTo(x1, y1);
        context.lineTo(x2, y2);
      }
      context.stroke();
      context.setLineDash([]);
    },
  };
  return brush;
}
