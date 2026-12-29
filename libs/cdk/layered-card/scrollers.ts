/** Tells whether nothing between the pointer and the view can still go up: then a pull down belongs to the card. */
export function isAtTop(view: HTMLElement, event: Event): boolean {
  let element = event.target as Element | null;
  while (element && element !== view) {
    if (element.scrollTop >= 1) return false;
    element = element.parentElement;
  }
  return view.scrollTop < 1;
}

/** Tells whether a list under the wheel can still scroll the way it turns. */
export function hasRoomInside(view: HTMLElement, event: WheelEvent): boolean {
  let element = event.target as Element | null;
  while (element && element !== view) {
    if (hasRoom(element, event.deltaY)) return true;
    element = element.parentElement;
  }
  return false;
}

/** Tells whether one element can scroll up or down any further. */
function hasRoom(element: Element, deltaY: number): boolean {
  const { scrollTop, scrollHeight, clientHeight } = element;
  const room = deltaY < 0 ? scrollTop : scrollHeight - clientHeight - scrollTop;
  return room >= 1 && /auto|scroll/.test(getComputedStyle(element).overflowY);
}
