// A value on its way in a drawing that has several of them: one step per frame of the shared loop (loop.ts), no timers of its own.
export interface Moving {
  at: number;
  /** Units per second. */
  speed: number;
  to: number;
  stiffness: number;
  damping: number;
}

export const moving = (at: number, stiffness: number, damping: number): Moving => ({ at, speed: 0, to: at, stiffness, damping });

/** Puts it somewhere, at once. */
export const put = (value: Moving, at: number): void => {
  value.at = value.to = at;
  value.speed = 0;
};

/** One frame. Returns whether it goes on. */
export function moveOn(value: Moving, seconds: number, precision: number): boolean {
  if (value.at === value.to && !value.speed) return false;
  for (let i = 0; i < 4; i++) {
    value.speed += ((value.to - value.at) * value.stiffness - value.speed * value.damping) * (seconds / 4);
    value.at += value.speed * (seconds / 4);
  }
  if (Math.abs(value.to - value.at) > precision || Math.abs(value.speed) > precision * 12) return true;
  put(value, value.to);
  return false;
}
