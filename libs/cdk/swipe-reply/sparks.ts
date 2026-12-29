const SPARKS = 7;

/** Throws sparks around the badge once the icon lands. They stay on the page until somebody removes them. */
export function throwSparks(badge: HTMLElement, delay: number): HTMLElement[] {
  return Array.from({ length: SPARKS }, (_, i) => {
    const spark = badge.ownerDocument.createElement("span");
    spark.setAttribute("data-reaction-spark", "");
    spark.setAttribute("aria-hidden", "true");
    badge.append(spark);
    spark.animate(sparkFrames(i), {
      delay,
      duration: 460,
      easing: "cubic-bezier(0.2, 0.7, 0.2, 1)",
      fill: "both",
    });
    return spark;
  });
}

/** The way of one spark: out from the middle, and a little down at the end. */
function sparkFrames(index: number): Keyframe[] {
  const angle = (index / SPARKS) * Math.PI * 2 + 0.4;
  const reach = 20 + (index % 3) * 5;
  /** Places the spark at a distance from the middle. */
  const at = (distance: number, drop = 0): string =>
    `translate(${Math.cos(angle) * distance}px, ${Math.sin(angle) * distance + drop}px)`;
  return [
    { opacity: 0, transform: `${at(9)} scale(1)` },
    { opacity: 1, transform: `${at(reach * 0.8)} scale(0.9)`, offset: 0.5 },
    { opacity: 0, transform: `${at(reach, 4)} scale(0.2)` },
  ];
}
