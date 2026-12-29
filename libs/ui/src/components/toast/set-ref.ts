/** Hands an element to a `ref()` signal or to a function. Nothing is taken back when the element goes. */
export const setRef = <E>(target: unknown, element: E): void => {
  if (typeof target !== "function") return;
  if ("set" in target && typeof target.set === "function") target.set(element);
  else (target as (element: E) => void)(element);
};
