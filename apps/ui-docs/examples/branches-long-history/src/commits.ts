import type { BranchesBranch, BranchesCommit } from "@rivetjs/ui/branches";

const WORK = ["Sort piers by distance", "Fix the summer timetable", "Cache the weather", "Shorter words on the ticket", "Test the ferry search"];
const TOPICS = ["map", "prices", "alerts", "tickets", "weather"];
const PEOPLE = ["Noor", "Mika", "Ola"];

/** A thousand commits: every 25 of them hold one branch of four commits and its merge. The two newest branches are still open. */
function makeHistory(): { commits: BranchesCommit[]; branches: BranchesBranch[] } {
  const commits: BranchesCommit[] = [];
  const branches: BranchesBranch[] = [];
  let main = "";
  let own = "";
  for (let i = 0; i < 1000; i++) {
    const [step, round] = [i % 25, Math.floor(i / 25)];
    const name = `${TOPICS[round % TOPICS.length]}-${round + 1}`;
    const id = (0x1a2b3c4 + i * 7_654_321).toString(16).slice(-7);
    const description = `${PEOPLE[i % PEOPLE.length]}, ${1000 - i} h ago`;
    const isOwn = step >= 6 && step < 14 && step % 2 === 0;
    const isMerge = step === 18 && round < 38;
    if (isOwn) {
      commits.push({ id, title: WORK[i % WORK.length]!, description, branch: name, parents: [step === 6 ? main : own] });
      own = id;
      if (step === 12) branches.push({ name, tip: id });
    } else {
      const title = isMerge ? `Merge ${name}` : WORK[i % WORK.length]!;
      commits.push({ id, title, description, branch: "main", parents: main ? (isMerge ? [main, own] : [main]) : [] });
      main = id;
    }
  }
  return { commits: commits.reverse(), branches: [{ name: "main", tip: main }, ...branches] };
}

export const { branches: BRANCHES, commits: COMMITS } = makeHistory();
