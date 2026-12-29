/** How far a mark is pulled up at the finger, in pixels. */
const PULL = 9;
/** How wide the pull is to both sides of the finger, in pixels. */
const REACH = 11;

/** A finger over the marks. */
interface MarkFinger {
  /** Where it is, as a share of the time. */
  share: number;
  /** Whether it still holds the time, or that is on its way back to now. */
  isHeld: boolean;
  /** Width of all marks together, in pixels. */
  width: number;
}

/** The `scale` of a mark. None and some are laid out differently: all marks have one while somebody holds. */
const scaleOf = (distance: number, height: number, isHeld: boolean): string => {
  const near = isHeld ? Math.exp(-((distance / REACH) ** 2)) : 0;
  if (near < 0.02) return isHeld ? "1" : "";
  const pull = height > PULL ? PULL / 2 : PULL;
  return `1 ${(1 + (near * pull) / height).toFixed(3)}`;
};

/** Stretches the marks near the finger and makes the later ones pale. */
export function pullMarks(marks: HTMLCollection, heights: readonly number[], finger: MarkFinger): void {
  const { share, isHeld, width } = finger;
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i] as HTMLElement;
    const at = (i + 0.5) / marks.length;
    mark.toggleAttribute("data-ahead", at > share);
    const scale = scaleOf((at - share) * width, heights[i] ?? 1, isHeld);
    if (mark.style.scale !== scale) mark.style.scale = scale;
  }
}
