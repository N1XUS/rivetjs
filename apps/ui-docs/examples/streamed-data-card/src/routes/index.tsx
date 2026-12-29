import { streamedData } from "@rivetjs/cdk/streamed-data";
import { For } from "@rivetjs/runtime/dom";
import { Button } from "@rivetjs/ui/button";
import { Card } from "@rivetjs/ui/card";
import { Skeleton } from "@rivetjs/ui/skeleton";
import { StreamingText } from "@rivetjs/ui/streaming-text";
import { askTrip, type Trip } from "../ask.ts";

export const head = { title: "Streamed data: Card" };

// #region demo
function TripCard() {
  const trip = streamedData<Trip>();
  const isRunning = () => trip.state() === "streaming";
  return (
    <div class="grid w-full max-w-md gap-4">
      <Card class="min-h-96">
        <Card.Header>
          <Card.Title>{trip.value("title") ?? "A weekend away"}</Card.Title>
          <Card.Description>{words[trip.state()]}</Card.Description>
        </Card.Header>
        <Card.Content>
          <ul class="grid gap-4">
            <For each={() => trip.value("days") ?? []} by={(_, index) => index}>
              {(day, index) => (
                <li class="grid grid-cols-[1fr_auto] gap-x-4">
                  <span class="font-medium">{day().name}</span>
                  {/* A price that is still being written reads as a wrong one. */}
                  <span class="tabular-nums">
                    {trip.isComplete(`days.${index()}.cost`) ? `€${day().cost}` : isRunning() ? <Skeleton class="h-4 w-10 rounded" /> : ""}
                  </span>
                  <StreamingText
                    class="col-span-2 text-sm text-muted"
                    isStreaming={isRunning() && !trip.isComplete(`days.${index()}.plan`)}
                    content={day().plan ?? ""}
                  />
                </li>
              )}
            </For>
          </ul>
        </Card.Content>
      </Card>
      <div class="flex gap-2">
        {isRunning() ? (
          <Button variant="secondary" onPress={() => trip.stop()}>
            Stop
          </Button>
        ) : (
          <>
            <Button onPress={() => trip.follow((signal) => askTrip(signal))}>Plan the trip</Button>
            <Button variant="secondary" onPress={() => trip.follow((signal) => askTrip(signal, 0.6))}>
              Lose the connection
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

const words = {
  idle: "Nothing planned yet",
  streaming: "Being planned",
  complete: "Ready",
  stopped: "Stopped. What is here stays",
  error: "The connection was lost. What is here stays",
};
// #endregion

export default function Page() {
  return (
    <div class="flex min-h-dvh items-start justify-center p-6">
      <TripCard />
    </div>
  );
}
