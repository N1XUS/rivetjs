/** Milliseconds the dust takes to come and to go. */
export const FADE = 420;

const COMMON = "position:absolute;inset:0;pointer-events:none;border-radius:inherit;";
const LOOKS = {
  // Behind the content of the ground.
  dust: `${COMMON}z-index:-1;overflow:hidden;opacity:0;transition:opacity ${FADE}ms`,
  sparks: `${COMMON}z-index:2`,
};

/** Adds an empty layer that covers the ground and takes no pointer. */
export function addLayer(ground: HTMLElement, name: keyof typeof LOOKS): HTMLElement {
  const layer = ground.ownerDocument.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.setAttribute("data-effort-layer", name);
  layer.style.cssText = LOOKS[name];
  ground.append(layer);
  return layer;
}
