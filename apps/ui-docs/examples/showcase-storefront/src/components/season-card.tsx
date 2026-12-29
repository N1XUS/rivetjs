import { Picture } from "@rivetjs/runtime/image";

import autumnImage from "../assets/season-autumn.jpg?image";
import springImage from "../assets/season-spring.jpg?image";
import summerImage from "../assets/season-summer.jpg?image";
import winterImage from "../assets/season-winter.jpg?image";
import type { Season } from "../season.ts";

// The same doorstep all year: shoes and mug stay, the rest changes. `wall` is the colour of the wall in the picture.
const CARDS = {
  winter: { image: winterImage, wall: "#dedcdd", title: "Wool for a cold start", text: "A ribbed beanie, knit runners, and a mug to warm your hands." },
  spring: { image: springImage, wall: "#e9dfd6", title: "Leave the coat at home", text: "A linen shirt, knit runners, and coffee out on the step." },
  summer: { image: summerImage, wall: "#ede1d7", title: "Light things for long days", text: "A canvas tote, runners that breathe, and lemons for the jug." },
  autumn: { image: autumnImage, wall: "#ded2c4", title: "Layers for the walk to work", text: "Knit runners, a wool beanie, and a mug for when you get there." },
};

/** Promo card of the shop: shows the things of one season and loads only the picture of that season. */
export function SeasonCard(props: { season: Season }) {
  const card = () => CARDS[props.season];

  return (
    <section class="season-card" data-season={props.season} style={{ "--season-wall": card().wall }}>
      <Picture image={card().image} alt="" priority sizes="(min-width: 640px) 580px, 100vw" class="season-card__picture" />
      <div class="season-card__words">
        <h1 class="text-2xl leading-[1.15] font-semibold tracking-[-0.02em] text-balance sm:text-[1.75rem]">{card().title}</h1>
        <p class="mt-2 hidden max-w-[20em] text-[0.9375rem] text-balance text-[#40372f] sm:block">{card().text}</p>
        <p class="mt-1.5 text-sm font-medium sm:mt-3 sm:text-[0.9375rem]">Free shipping over $100.</p>
      </div>
    </section>
  );
}
