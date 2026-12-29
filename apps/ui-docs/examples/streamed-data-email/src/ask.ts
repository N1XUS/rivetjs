import { streamPatches } from "tetra-stream";

export interface Email {
  to: string;
  subject: string;
  body: string;
}

const answer: Email = {
  to: "ivo@example.com",
  subject: "Keys for Saturday",
  body: "Hi Ivo, we arrive on Saturday at 9:30. Could you leave the keys with the neighbour on the third floor?",
};

async function* words(signal: AbortSignal) {
  const text = JSON.stringify(answer);
  for (let at = 0; at < text.length && !signal.aborted; at += 3) {
    yield text.slice(at, at + 3);
    await new Promise((done) => setTimeout(done, 30));
  }
}

export const askEmail = (signal: AbortSignal) => streamPatches(words(signal), { format: "json" });
