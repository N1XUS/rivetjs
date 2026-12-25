import { simulateVoice } from "@rivetjs/cdk/voice";
import { signal } from "@rivetjs/reactivity";
import { Avatar } from "@rivetjs/ui/avatar";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { VoiceVisualizer } from "@rivetjs/ui/voice-visualizer";

export const head = { title: "VoiceVisualizer: Call participants" };

// #region demo
const people = [
  { id: "maya", name: "Maya Lindqvist", initials: "ML", role: "Host", voice: simulateVoice({ seed: 1 }) },
  { id: "tom", name: "Tom Keller", initials: "TK", role: "Berlin", voice: simulateVoice({ seed: 2 }) },
  { id: "aiko", name: "Aiko Mori", initials: "AM", role: "On the phone", voice: simulateVoice({ seed: 3 }) },
];

export function Participants() {
  const speaker = signal(0);
  return (
    <Card class="w-full max-w-sm">
      <Card.Header>
        <Card.Title>Design review</Card.Title>
        <Card.Description id="now" role="status">
          {`${people[speaker()]!.name} is speaking`}
        </Card.Description>
      </Card.Header>
      <Card.Content>
        <ul class="m-0 flex list-none flex-col gap-4 p-0 py-2">
          {people.map((person, i) => (
            <li id={person.id} class="flex items-center gap-3">
              <Avatar>
                <Avatar.Fallback>{person.initials}</Avatar.Fallback>
              </Avatar>
              <span class="flex min-w-0 flex-1 flex-col">
                <span class="truncate text-sm font-medium">{person.name}</span>
                <span class="text-sm text-muted">{person.role}</span>
              </span>
              {/* The card says who speaks, so the bars stay quiet for screen readers. */}
              <VoiceVisualizer size="sm" color="accent" statusLabel="" state={speaker() === i ? "speaking" : "idle"} voice={person.voice} />
            </li>
          ))}
        </ul>
      </Card.Content>
      <Card.Footer>
        <Button id="pass" size="sm" variant="secondary" onPress={() => speaker.set((speaker() + 1) % people.length)}>
          Next speaker
        </Button>
      </Card.Footer>
    </Card>
  );
}
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-center justify-center p-6">
      <Participants />
    </div>
  );
}
