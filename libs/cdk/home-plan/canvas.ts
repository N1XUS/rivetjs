/** Pixels of a canvas for one CSS pixel. More than two cost time and are not seen. */
const MOST_PIXELS = 2;

/** Gives a canvas the size it is seen in, empties it and lets the pen draw in CSS pixels. */
export function clearCanvas(context: CanvasRenderingContext2D, width: number, height: number): void {
  const { canvas } = context;
  const density = Math.min(MOST_PIXELS, canvas.ownerDocument.defaultView!.devicePixelRatio || 1);
  const [w, h] = [Math.round(width * density), Math.round(height * density)];
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
}
