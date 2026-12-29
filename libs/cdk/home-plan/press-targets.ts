import { controlIn } from "../gestures/index.tsx";

/** Buttons that lie on the picture: the home is turned and moved over them. */
const ON_PICTURE =
  "[data-home-plan-room], [data-home-plan-device], [data-home-plan-thing], [data-home-plan-floor]";

/** Whether something is in the buttons at the top or in the layer of the app: what happens there is not for the home. */
export const isApart = (target: EventTarget | null): boolean =>
  (target as Element).closest("[data-home-plan-controls], [data-home-plan-overlay]") !== null;

/** Whether something is in the layer of the app over the picture, which has its keys for itself. */
export const isInOverlay = (target: EventTarget | null): boolean =>
  (target as Element).closest("[data-home-plan-overlay]") !== null;

/** Whether a control keeps its press for itself. Rooms, things and devices do not: they lie on the picture. */
export const isForControl = (target: EventTarget | null, root: Element): boolean =>
  isApart(target) || controlIn(target, root)?.matches(ON_PICTURE) === false;
