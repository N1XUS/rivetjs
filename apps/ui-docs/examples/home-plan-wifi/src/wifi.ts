import { signal } from "@rivetjs/reactivity";
import type { HomePlanLayer } from "@rivetjs/ui/home-plan";

const ROUTER = [335, 13, 347, 25] as const;

export function createWifi(): HomePlanLayer {
  const isOn = signal(true);
  /** 0 to 1, follows `isOn`. */
  let power = 1;
  let time = 0;
  /** Seconds of motion, then the plan rests. */
  let left = 6;

  return {
    // On the floor: walls and furniture hide it.
    floor({ pen }) {
      for (let i = 0; i < 3; i++) {
        const far = (time * 0.25 + i / 3) % 1;
        pen.beginPath();
        pen.arc(341, 19, 20 + far * 190, 0, 7);
        pen.lineWidth = 3;
        pen.strokeStyle = `rgba(59, 141, 255, ${0.6 * power * (1 - far)})`;
        pen.stroke();
      }
    },
    // Stands on the counter. Press it.
    things: [
      {
        box: ROUTER,
        height: 20,
        room: "kitchen",
        label: () => `Wi-Fi ${isOn() ? "on" : "off"}`,
        onPress() {
          isOn.set(!isOn());
          left = 6;
        },
        draw({ box, pen }) {
          box(ROUTER, { from: 14, height: 20, color: "gray" });
          pen.globalAlpha *= power;
          box(ROUTER, { from: 14, height: 20, color: "var(--accent)" });
        },
      },
    ],
    // Words at a point of the home, 64 above the floor.
    pins: [{ at: [341, 19], height: 64, text: () => (isOn() ? "Wi-Fi 640 Mbps" : "Wi-Fi off") }],
    // Before every picture. `true` asks for another one.
    frame(seconds) {
      time += seconds;
      power += ((isOn() ? 1 : 0) - power) * Math.min(1, seconds * 9);
      left -= seconds;
      return left > 0;
    },
  };
}
