import ama from "../assets/avatar-person-4.jpg?image";
import bloom from "../assets/cover-bloom.jpg?image";
import cherries from "../assets/cherries.jpg?image";
import dune from "../assets/cover-dune.jpg?image";
import ember from "../assets/cover-ember.jpg?image";
import kenji from "../assets/avatar-person-5.jpg?image";
import oranges from "../assets/oranges.jpg?image";
import pine from "../assets/cover-pine.jpg?image";
import tide from "../assets/cover-tide.jpg?image";

export interface Stop {
  id: string;
  time: string;
  what: string;
  where: string;
  isDone?: boolean;
}

export const STOPS: Stop[] = [
  { id: "bikes", time: "10:00", what: "Pick up the bikes", where: "Harbour, shed 4" },
  { id: "ferry", time: "14:10", what: "Ferry to the island", where: "Gate 3" },
  { id: "house", time: "15:30", what: "Keys for the house", where: "Blue door by the church" },
  { id: "swim", time: "17:00", what: "Swim before dinner", where: "North beach" },
  { id: "dinner", time: "19:30", what: "Fish soup", where: "Ama cooks" },
];
/** What the others added meanwhile: it comes with a pull. */
export const LATE_STOP: Stop = { id: "stars", time: "23:00", what: "Look at the stars", where: "Behind the dunes" };

export interface Photo {
  id: string;
  name: string;
  src: string;
}

const SHOTS = [
  { name: "Evening tide", src: tide.src },
  { name: "Dunes", src: dune.src },
  { name: "Pine forest", src: pine.src },
  { name: "Last light", src: ember.src },
  { name: "Peony", src: bloom.src },
  { name: "Oranges", src: oranges.src },
  { name: "Cherries", src: cherries.src },
];
export const PHOTOS: Photo[] = Array.from({ length: 28 }, (_, i) => {
  const shot = SHOTS[(i * 3 + Math.floor(i / 7)) % SHOTS.length]!;
  return { id: `photo-${i + 1}`, name: `${shot.name}, ${i + 1}`, src: shot.src };
});

export interface Message {
  id: string;
  author: string;
  image?: string;
  text: string;
  photos?: Photo[];
  reaction: string | null;
  /** The message this one answers. */
  quote?: { author: string; text: string };
}

export const MESSAGES: Message[] = [
  { id: "m1", author: "Kenji", image: kenji.src, text: "Bikes are booked, five of them.", reaction: "thumbs-up" },
  { id: "m2", author: "You", text: "I bring the pump", reaction: null },
  { id: "m3", author: "Ama", image: ama.src, text: "Who has photos from last year? I want to print one for the kitchen.", reaction: null },
];

export { dune };
