/** Pictures in a row without a stroke that make a canvas count as resting. */
const QUIET = 4;

/**
 * Waits until nothing is drawn any more, on any canvas. The end of a movement is less than a pixel, and a busy machine leaves out
 * frames, so two equal pictures do not say that it rests: a frame in which nobody cleared a canvas does.
 */
export async function canvasRest(): Promise<void> {
  const { prototype } = CanvasRenderingContext2D;
  const { clearRect } = prototype;
  let strokes = 0;
  prototype.clearRect = function (...box) {
    strokes++;
    clearRect.apply(this, box);
  };
  try {
    for (let quiet = 0; quiet < QUIET;) {
      strokes = 0;
      await new Promise((resolve) => setTimeout(resolve, 40));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      quiet = strokes ? 0 : quiet + 1;
    }
  } finally {
    prototype.clearRect = clearRect;
  }
}
