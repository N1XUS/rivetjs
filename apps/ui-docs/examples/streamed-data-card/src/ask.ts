import { streamPatches } from "tetra-stream";

export interface Trip {
  title: string;
  days: { name: string; plan: string; cost: number }[];
}

const answer: Trip = {
  title: "Three days in Ghent",
  days: [
    { name: "Friday", plan: "Train at 9:12, the castle after lunch, dinner by the canal.", cost: 84 },
    { name: "Saturday", plan: "Boat at 10:00, the design museum, a concert at 20:00.", cost: 112 },
    { name: "Sunday", plan: "Flower market, coffee, train home at 15:40.", cost: 46 },
  ],
};

/** Stands in for a model. `until`: where the line breaks. */
async function* words(signal: AbortSignal, until = 1) {
  const text = JSON.stringify(answer);
  for (let at = 0; at < text.length * until; at += 4) {
    await new Promise((done) => setTimeout(done, 28));
    if (signal.aborted) return;
    yield text.slice(at, at + 4);
  }
  if (until < 1) throw new Error("The connection was lost");
}

// With a server of yours: `async (signal) => fromSSE(await fetch("/api/trip", { method: "POST", signal }))`, from "tetra-stream/client".
export const askTrip = (signal: AbortSignal, until?: number) => streamPatches(words(signal, until), { format: "json" });
