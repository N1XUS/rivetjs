/** The thumb gives a hop when it arrives. */
export const hop = (thumb: HTMLElement): void => {
  thumb.animate([{ scale: 1 }, { scale: 1.17 }, { scale: 0.97 }, { scale: 1 }], {
    duration: 420,
    easing: "ease-out",
  });
};

/** A shine runs along the line once, in the direction of reading. */
export const runShine = (shine: HTMLElement | null, isRtl: boolean): void => {
  const way = isRtl ? -1 : 1;
  shine?.animate([{ transform: `translateX(${-110 * way}%)` }, { transform: `translateX(${110 * way}%)` }], {
    duration: 900,
    delay: 60,
    easing: "cubic-bezier(.4, 0, .3, 1)",
    fill: "backwards",
  });
};

/** The stars of the line blink one after the other, no two of them alike. */
export const blinkStars = (stars: Iterable<Element>): void => {
  let i = 0;
  for (const star of stars) {
    star.animate(
      [
        { scale: 1, rotate: "0deg" },
        { scale: 0.45, rotate: "20deg" },
        { scale: 1.25, rotate: "50deg" },
        { scale: 1, rotate: "90deg" },
      ],
      { duration: 620 + ((i * 37) % 160), delay: 300 + i * 110, easing: "ease-in-out" },
    );
    i++;
  }
};
