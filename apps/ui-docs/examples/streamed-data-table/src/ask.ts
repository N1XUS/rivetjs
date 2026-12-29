import { streamPatches } from "tetra-stream";

const answer = `Guest,Nights,Total
Ana Kovač,3,€240
Ivo Marić,1,€80
Mira Horvat,5,€395
"Novak, Luka",2,€160
Petra Babić,4,€312
`;

async function* words(signal: AbortSignal) {
  for (let at = 0; at < answer.length && !signal.aborted; at += 3) {
    yield answer.slice(at, at + 3);
    await new Promise((done) => setTimeout(done, 40));
  }
}

export const askGuests = (signal: AbortSignal) => streamPatches(words(signal), { format: "csv" });
