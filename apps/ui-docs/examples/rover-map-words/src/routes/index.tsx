import type { HomePlanShape } from "@rivetjs/cdk/home-plan";
import { signal, untrack } from "@rivetjs/reactivity";
import { RoverMap, type RoverMapLabels, type RoverRobot } from "@rivetjs/ui/rover-map";

export const head = { title: "RoverMap: Your colors and words" };

// #region demo
const FLAT: HomePlanShape = {
  rooms: [
    { id: "room", name: "Кімната", box: [0, 0, 150, 110] },
    { id: "kitchen", name: "Кухня", box: [150, 0, 260, 110] },
  ],
  // Between the two walls in the middle is an open passage.
  walls: [
    [0, 0, 260, 0],
    [0, 110, 260, 110],
    [0, 0, 0, 110],
    [260, 0, 260, 110],
    [150, 0, 150, 30],
    [150, 70, 150, 110],
  ],
  lamps: [],
  furniture: [{ box: [12, 12, 70, 34], height: 10 }],
};
const LABELS: Partial<RoverMapLabels> = {
  choose: () => "Оберіть кімнати",
  chosen: (count, _, minutes) => `Кімнат: ${count}${minutes ? `, близько ${minutes}` : ""}`,
  unanswered: "Робот не відповідає",
  start: "Почати",
  dock: "На базу",
  nth: (part, n) => `${part}, номер ${n}`,
};

export function Vacuum() {
  const robot = signal<RoverRobot>({ id: "vacuum", name: "Пилосос", state: "idle", dock: [75, 92], order: [] });
  return (
    <RoverMap
      id="rover"
      class="max-w-sm"
      aria-label="Пилосос"
      colors={{ accent: "#0f8a6d", floor: "#f3ead9", walls: "#cdbfa6", furniture: "#dccfb8" }}
      labels={LABELS}
      locale="uk-UA"
      plan={FLAT}
      robots={[robot()]}
      onOrderChange={(_, order) => {
        robot.set({ ...untrack(robot), order, left: order.length * 6 || undefined });
      }}
      // It is switched off: no answer.
      onStart={() => new Promise((_, reject) => setTimeout(() => reject(new Error("no answer")), 900))}
    />
  );
}
// #endregion

export default function Demo() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-4">
      <Vacuum />
    </div>
  );
}
