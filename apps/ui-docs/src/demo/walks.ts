import dune from "../../examples/_assets/cover-dune.jpg?image";
import pine from "../../examples/_assets/cover-pine.jpg?image";
import tide from "../../examples/_assets/cover-tide.jpg?image";

/** Data of the pages under `/demo/walks/` (`src/routes/demo/walks`), shown by the example `swipe-back-router`. */
export const WALKS = [
  {
    id: "dune",
    title: "Over the dunes",
    place: "Skagen",
    length: "9 km",
    image: dune.src,
    text: "Start before the wind does. The last kilometre is soft sand, so keep some water.",
  },
  {
    id: "pine",
    title: "Pine ridge",
    place: "Harz",
    length: "14 km",
    image: pine.src,
    text: "Up through the old forest, then along the ridge with a view on both sides.",
  },
  {
    id: "tide",
    title: "Between the tides",
    place: "Sylt",
    length: "6 km",
    image: tide.src,
    text: "Only at low tide. The board at the car park says when to turn around.",
  },
];
